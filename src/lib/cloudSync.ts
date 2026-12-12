import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

export interface SyncStatusSnapshot {
  syncing: boolean;
  lastSyncedAt: string | null;
  error: string | null;
  email?: string | null;
}

export interface SyncOperationResult {
  ok: boolean;
  restoredCount: number;
  error?: string | null;
}

type Listener = (state: SyncStatusSnapshot) => void;

const EXCLUDED_KEY_PREFIXES = [
  'sb-',
  'supabase',
  'EXPO_',
  'expo-',
  '__expo',
  'loglevel',
  'debug',
  'ally-supports-cache',
];
const SYNC_DEBOUNCE_MS = 2500;
const PULL_COOLDOWN_MS = 5000;

class CloudSyncEngine {
  private state: SyncStatusSnapshot = {
    syncing: false,
    lastSyncedAt: null,
    error: null,
    email: null,
  };
  private listeners = new Set<Listener>();
  private restoreListeners = new Set<() => void>();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private isRestoring = false;
  private isUploading = false;
  private isLoggedIn = false;
  private lastPayloadHash = '';
  private lastPullTimestamp = 0;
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

  getState(): SyncStatusSnapshot {
    return { ...this.state };
  }

  private updateState(partial: Partial<SyncStatusSnapshot>) {
    const next = { ...this.state, ...partial };
    if (
      next.syncing === this.state.syncing &&
      next.lastSyncedAt === this.state.lastSyncedAt &&
      next.error === this.state.error &&
      next.email === this.state.email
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
        this.isLoggedIn = true;
        this.updateState({
          syncing: false,
          email: user.email ?? null,
          error: null,
        });
        await this.pullFromCloud(true);
      } else {
        this.isLoggedIn = false;
        this.updateState({ syncing: false, email: null });
      }
    } catch (e: any) {
      this.updateState({
        syncing: false,
        error: e?.message ?? 'セッション確認エラー',
      });
    }

    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        if (this.isLoggedIn && this.state.email === (session.user.email ?? null)) {
          return;
        }
        this.isLoggedIn = true;
        this.updateState({
          syncing: false,
          email: session.user.email ?? null,
          error: null,
        });
        await this.pullFromCloud(true);
      } else if (event === 'SIGNED_OUT') {
        this.isLoggedIn = false;
        if (this.debounceTimer) clearTimeout(this.debounceTimer);
        this.lastPayloadHash = '';
        this.updateState({
          syncing: false,
          email: null,
          lastSyncedAt: null,
          error: null,
        });
      }
    });
  }

  private isSyncableKey(key: string): boolean {
    if (!key) return false;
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
    if (this.isRestoring || !this.isLoggedIn) return;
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

  async pushToCloud(): Promise<SyncOperationResult> {
    if (this.isRestoring || this.isUploading) {
      return { ok: true, restoredCount: 0 };
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) {
      this.isLoggedIn = false;
      this.updateState({ syncing: false, email: null });
      return { ok: false, restoredCount: 0, error: '未ログインです' };
    }

    this.isLoggedIn = true;
    this.isUploading = true;
    this.updateState({ syncing: true, error: null });

    try {
      const snapshot = await this.collectLocalSnapshot();
      const serialized = JSON.stringify(snapshot);
      const nowIso = new Date().toISOString();

      if (serialized === this.lastPayloadHash) {
        this.updateState({
          syncing: false,
          lastSyncedAt: this.state.lastSyncedAt ?? nowIso,
        });
        return { ok: true, restoredCount: 0 };
      }

      const { error } = await supabase.from('user_sync_data').upsert(
        {
          user_id: user.id,
          payload: snapshot,
          updated_at: nowIso,
        },
        { onConflict: 'user_id' }
      );

      if (error) throw error;

      this.lastPayloadHash = serialized;
      this.updateState({
        syncing: false,
        email: user.email ?? null,
        lastSyncedAt: nowIso,
        error: null,
      });
      return { ok: true, restoredCount: 0 };
    } catch (e: any) {
      const msg = e?.message ?? 'クラウド保存に失敗しました';
      this.updateState({
        syncing: false,
        error: msg,
      });
      return { ok: false, restoredCount: 0, error: msg };
    } finally {
      this.isUploading = false;
    }
  }

  async pullFromCloud(silentIfIdentical = false, onDone?: () => void): Promise<SyncOperationResult> {
    if (this.isRestoring) {
      return { ok: true, restoredCount: 0 };
    }
    const now = Date.now();
    if (silentIfIdentical && now - this.lastPullTimestamp < PULL_COOLDOWN_MS) {
      return { ok: true, restoredCount: 0 };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) {
      this.isLoggedIn = false;
      this.updateState({ syncing: false, email: null });
      return { ok: false, restoredCount: 0, error: '未ログインです' };
    }

    this.isLoggedIn = true;
    this.isRestoring = true;
    this.lastPullTimestamp = now;
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.updateState({ syncing: true, error: null });

    try {
      const { data, error } = await supabase
        .from('user_sync_data')
        .select('payload, updated_at')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      const remotePayload = (data?.payload ?? {}) as Record<string, string>;
      const entries = Object.entries(remotePayload).filter(
        ([k, v]) => this.isSyncableKey(k) && typeof v === 'string'
      );
      const cleanRemoteObj: Record<string, string> = {};
      for (const [k, v] of entries) {
        cleanRemoteObj[k] = v;
      }
      const remoteSerialized = JSON.stringify(cleanRemoteObj);
      const syncedTimestamp = data?.updated_at ?? new Date().toISOString();

      if (entries.length === 0) {
        this.updateState({
          syncing: false,
          email: user.email ?? null,
          lastSyncedAt: syncedTimestamp,
        });
        return { ok: true, restoredCount: 0 };
      }

      const localSnapshot = await this.collectLocalSnapshot();
      if (JSON.stringify(localSnapshot) === remoteSerialized) {
        this.lastPayloadHash = remoteSerialized;
        this.updateState({
          syncing: false,
          email: user.email ?? null,
          lastSyncedAt: syncedTimestamp,
        });
        return { ok: true, restoredCount: 0 };
      }

      await AsyncStorage.multiSet(entries);

      this.lastPayloadHash = remoteSerialized;
      this.updateState({
        syncing: false,
        email: user.email ?? null,
        lastSyncedAt: syncedTimestamp,
        error: null,
      });

      this.notifyRestored();
      if (typeof onDone === 'function') onDone();
      return { ok: true, restoredCount: entries.length };
    } catch (e: any) {
      const msg = e?.message ?? 'クラウド復元に失敗しました';
      this.updateState({
        syncing: false,
        error: msg,
      });
      return { ok: false, restoredCount: 0, error: msg };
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

export function getSyncState(): SyncStatusSnapshot {
  return cloudSync.getState();
}

export const pushAllDataToCloud = () => cloudSync.pushToCloud();
export const syncNow = () => cloudSync.pushToCloud();
export const pushToCloud = () => cloudSync.pushToCloud();

export const pullAllDataFromCloud = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);
export const restoreFromCloud = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);
export const pullFromCloud = (cb?: () => void) => cloudSync.pullFromCloud(false, cb);