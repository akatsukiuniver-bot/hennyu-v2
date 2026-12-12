import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

export type SyncStatus = 'logged_out' | 'idle' | 'syncing' | 'synced' | 'error';

export interface SyncState {
  status: SyncStatus;
  email: string | null;
  lastSyncedAt: string | null;
  errorMessage: string | null;
}

type Listener = (state: SyncState) => void;

const EXCLUDED_KEY_PREFIXES = ['sb-', 'supabase.auth.token'];
const SYNC_DEBOUNCE_MS = 2500;

class CloudSyncEngine {
  private state: SyncState = {
    status: 'logged_out',
    email: null,
    lastSyncedAt: null,
    errorMessage: null,
  };
  private listeners = new Set<Listener>();
  private restoreListeners = new Set<() => void>();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private isRestoring = false;
  private isUploading = false;
  private lastPayloadHash = '';
  private initialized = false;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => {
      this.listeners.delete(listener);
    };
  }

  onRestored(cb: () => void): () => void {
    this.restoreListeners.add(cb);
    return () => {
      this.restoreListeners.delete(cb);
    };
  }

  setOnDataRestored(cb: (() => void) | null) {
    if (cb) {
      this.restoreListeners.clear();
      this.restoreListeners.add(cb);
    }
  }

  private notifyRestored() {
    this.restoreListeners.forEach((cb) => {
      try {
        cb();
      } catch {}
    });
  }

  getState(): SyncState {
    return { ...this.state };
  }

  private updateState(partial: Partial<SyncState>) {
    const next = { ...this.state, ...partial };
    if (
      next.status === this.state.status &&
      next.email === this.state.email &&
      next.lastSyncedAt === this.state.lastSyncedAt &&
      next.errorMessage === this.state.errorMessage
    ) {
      return;
    }
    this.state = next;
    this.listeners.forEach((l) => l({ ...this.state }));
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;
    this.hookAsyncStorage();

    try {
      const { data } = await supabase.auth.getSession();
      const user = data?.session?.user;
      if (user) {
        this.updateState({
          status: 'idle',
          email: user.email ?? null,
          errorMessage: null,
        });
        await this.pullFromCloud(true);
      } else {
        this.updateState({ status: 'logged_out', email: null });
      }
    } catch (e: any) {
      this.updateState({
        status: 'error',
        errorMessage: e?.message ?? 'セッション確認エラー',
      });
    }

    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        this.updateState({
          status: 'idle',
          email: session.user.email ?? null,
          errorMessage: null,
        });
        await this.pullFromCloud(true);
      } else if (event === 'SIGNED_OUT') {
        if (this.debounceTimer) clearTimeout(this.debounceTimer);
        this.lastPayloadHash = '';
        this.updateState({
          status: 'logged_out',
          email: null,
          lastSyncedAt: null,
          errorMessage: null,
        });
      }
    });
  }

  private isSyncableKey(key: string): boolean {
    return !EXCLUDED_KEY_PREFIXES.some((prefix) => key.startsWith(prefix));
  }

  private hookAsyncStorage() {
    const origSetItem = AsyncStorage.setItem.bind(AsyncStorage);
    const origRemoveItem = AsyncStorage.removeItem.bind(AsyncStorage);
    const origMultiSet = AsyncStorage.multiSet.bind(AsyncStorage);
    const origMultiRemove = AsyncStorage.multiRemove.bind(AsyncStorage);

    AsyncStorage.setItem = async (key: string, value: string, callback?: any) => {
      const res = await origSetItem(key, value, callback);
      if (!this.isRestoring && this.isSyncableKey(key)) {
        this.scheduleUpload();
      }
      return res;
    };

    AsyncStorage.removeItem = async (key: string, callback?: any) => {
      const res = await origRemoveItem(key, callback);
      if (!this.isRestoring && this.isSyncableKey(key)) {
        this.scheduleUpload();
      }
      return res;
    };

    AsyncStorage.multiSet = async (keyValuePairs: readonly [string, string][], callback?: any) => {
      const res = await origMultiSet(keyValuePairs, callback);
      if (!this.isRestoring && keyValuePairs.some(([k]) => this.isSyncableKey(k))) {
        this.scheduleUpload();
      }
      return res;
    };

    AsyncStorage.multiRemove = async (keys: readonly string[], callback?: any) => {
      const res = await origMultiRemove(keys, callback);
      if (!this.isRestoring && keys.some((k) => this.isSyncableKey(k))) {
        this.scheduleUpload();
      }
      return res;
    };
  }

  scheduleUpload() {
    if (this.isRestoring || this.state.status === 'logged_out') return;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      void this.pushToCloud();
    }, SYNC_DEBOUNCE_MS);
  }

  private async collectLocalSnapshot(): Promise<Record<string, string>> {
    const allKeys = await AsyncStorage.getAllKeys();
    const targetKeys = allKeys.filter((k) => this.isSyncableKey(k));
    if (targetKeys.length === 0) return {};
    const pairs = await AsyncStorage.multiGet(targetKeys);
    const snapshot: Record<string, string> = {};
    for (const [k, v] of pairs) {
      if (v !== null) snapshot[k] = v;
    }
    return snapshot;
  }

  async pushToCloud(): Promise<boolean> {
    if (this.isRestoring || this.isUploading) return false;
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) {
      this.updateState({ status: 'logged_out', email: null });
      return false;
    }

    this.isUploading = true;
    this.updateState({ status: 'syncing', errorMessage: null });

    try {
      const snapshot = await this.collectLocalSnapshot();
      const serialized = JSON.stringify(snapshot);
      if (serialized === this.lastPayloadHash) {
        this.updateState({
          status: 'synced',
          lastSyncedAt: this.state.lastSyncedAt ?? new Date().toLocaleTimeString(),
        });
        return true;
      }

      const { error } = await supabase.from('user_sync_data').upsert(
        {
          user_id: user.id,
          payload: snapshot,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );

      if (error) throw error;

      this.lastPayloadHash = serialized;
      this.updateState({
        status: 'synced',
        email: user.email ?? null,
        lastSyncedAt: new Date().toLocaleTimeString(),
        errorMessage: null,
      });
      return true;
    } catch (e: any) {
      this.updateState({
        status: 'error',
        errorMessage: e?.message ?? 'クラウド保存に失敗しました',
      });
      return false;
    } finally {
      this.isUploading = false;
    }
  }

  async pullFromCloud(silentIfIdentical = false, onDone?: () => void): Promise<boolean> {
    if (this.isRestoring) return false;
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) {
      this.updateState({ status: 'logged_out', email: null });
      return false;
    }

    this.isRestoring = true;
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.updateState({ status: 'syncing', errorMessage: null });

    try {
      const { data, error } = await supabase
        .from('user_sync_data')
        .select('payload, updated_at')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      const remotePayload = (data?.payload ?? {}) as Record<string, string>;
      const remoteSerialized = JSON.stringify(remotePayload);

      if (Object.keys(remotePayload).length === 0) {
        this.updateState({
          status: 'synced',
          email: user.email ?? null,
          lastSyncedAt: new Date().toLocaleTimeString(),
        });
        return true;
      }

      const localSnapshot = await this.collectLocalSnapshot();
      if (silentIfIdentical && JSON.stringify(localSnapshot) === remoteSerialized) {
        this.lastPayloadHash = remoteSerialized;
        this.updateState({
          status: 'synced',
          email: user.email ?? null,
          lastSyncedAt: new Date().toLocaleTimeString(),
        });
        return true;
      }

      const entries = Object.entries(remotePayload).filter(([k, v]) => this.isSyncableKey(k) && typeof v === 'string');
      if (entries.length > 0) {
        await AsyncStorage.multiSet(entries);
      }

      this.lastPayloadHash = remoteSerialized;
      this.updateState({
        status: 'synced',
        email: user.email ?? null,
        lastSyncedAt: new Date().toLocaleTimeString(),
        errorMessage: null,
      });

      this.notifyRestored();
      if (typeof onDone === 'function') onDone();
      return true;
    } catch (e: any) {
      this.updateState({
        status: 'error',
        errorMessage: e?.message ?? 'クラウド復元に失敗しました',
      });
      return false;
    } finally {
      this.isRestoring = false;
    }
  }
}

export const cloudSync = new CloudSyncEngine();

export function installAutoCloudSync(onDataRestored?: () => void) {
  if (typeof onDataRestored === 'function') {
    cloudSync.setOnDataRestored(onDataRestored);
  }
  void cloudSync.init();
}

export function subscribeSyncStatus(listener: Listener): () => void {
  return cloudSync.subscribe(listener);
}

export function subscribeCloudSync(listener: Listener): () => void {
  return cloudSync.subscribe(listener);
}

export function subscribeDataRestored(cb: () => void): () => void {
  return cloudSync.onRestored(cb);
}

export function getSyncState(): SyncState {
  return cloudSync.getState();
}

export const syncNow = () => cloudSync.pushToCloud();
export const pushNow = () => cloudSync.pushToCloud();
export const pushToCloud = () => cloudSync.pushToCloud();
export const pushAllToCloud = () => cloudSync.pushToCloud();
export const uploadToCloud = () => cloudSync.pushToCloud();
export const syncToCloud = () => cloudSync.pushToCloud();
export const triggerCloudPush = () => cloudSync.pushToCloud();

export const restoreNow = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);
export const restoreFromCloud = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);
export const pullNow = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);
export const pullFromCloud = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);
export const pullAllFromCloud = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);
export const downloadFromCloud = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);
export const fetchFromCloud = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);
export const triggerCloudPull = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);