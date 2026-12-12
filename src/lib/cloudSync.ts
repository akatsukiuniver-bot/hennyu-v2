import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

type SyncListener = (status: {
  syncing: boolean;
  lastSyncedAt: string | null;
  error: string | null;
}) => void;

const EXCLUDED_KEY_PREFIXES = ['sb-', 'supabase.'];
const EXCLUDED_EXACT_KEYS = ['hennyu_cloud_last_synced_at'];

let isHookInstalled = false;
let isApplyingRemote = false;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let currentStatus = {
  syncing: false,
  lastSyncedAt: null as string | null,
  error: null as string | null,
};

const listeners = new Set<SyncListener>();

function notifyListeners() {
  listeners.forEach((listener) => listener({ ...currentStatus }));
}

export function subscribeSyncStatus(listener: SyncListener): () => void {
  listeners.add(listener);
  listener({ ...currentStatus });
  return () => {
    listeners.delete(listener);
  };
}

function shouldSyncKey(key: string): boolean {
  if (!key || EXCLUDED_EXACT_KEYS.includes(key)) return false;
  return !EXCLUDED_KEY_PREFIXES.some((prefix) => key.startsWith(prefix));
}

export async function collectAllLocalData(): Promise<Record<string, string>> {
  const allKeys = await AsyncStorage.getAllKeys();
  const targetKeys = allKeys.filter(shouldSyncKey);
  if (targetKeys.length === 0) return {};
  const pairs = await AsyncStorage.multiGet(targetKeys);
  const payload: Record<string, string> = {};
  for (const [k, v] of pairs) {
    if (v !== null) {
      payload[k] = v;
    }
  }
  return payload;
}

export async function pushAllDataToCloud(): Promise<{ ok: boolean; error?: string }> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) return { ok: false, error: '未ログイン' };

    currentStatus = { ...currentStatus, syncing: true, error: null };
    notifyListeners();

    const payload = await collectAllLocalData();
    const nowIso = new Date().toISOString();

    const { error } = await supabase.from('user_sync_data').upsert({
      user_id: user.id,
      payload,
      updated_at: nowIso,
    });

    if (error) {
      currentStatus = { ...currentStatus, syncing: false, error: error.message };
      notifyListeners();
      return { ok: false, error: error.message };
    }

    await AsyncStorage.setItem('hennyu_cloud_last_synced_at', nowIso);
    currentStatus = { syncing: false, lastSyncedAt: nowIso, error: null };
    notifyListeners();
    return { ok: true };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '同期エラー';
    currentStatus = { ...currentStatus, syncing: false, error: msg };
    notifyListeners();
    return { ok: false, error: msg };
  }
}

export async function pullAllDataFromCloud(): Promise<{
  ok: boolean;
  restoredCount: number;
  error?: string;
}> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) return { ok: false, restoredCount: 0, error: '未ログイン' };

    currentStatus = { ...currentStatus, syncing: true, error: null };
    notifyListeners();

    const { data, error } = await supabase
      .from('user_sync_data')
      .select('payload, updated_at')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      currentStatus = { ...currentStatus, syncing: false, error: error.message };
      notifyListeners();
      return { ok: false, restoredCount: 0, error: error.message };
    }

    if (!data || !data.payload || typeof data.payload !== 'object') {
      currentStatus = { ...currentStatus, syncing: false, error: null };
      notifyListeners();
      return { ok: true, restoredCount: 0 };
    }

    const entries = Object.entries(data.payload as Record<string, unknown>).filter(
      ([k, v]) => shouldSyncKey(k) && typeof v === 'string'
    ) as [string, string][];

    if (entries.length > 0) {
      isApplyingRemote = true;
      try {
        await AsyncStorage.multiSet(entries);
      } finally {
        isApplyingRemote = false;
      }
    }

    const syncedAt = data.updated_at || new Date().toISOString();
    await AsyncStorage.setItem('hennyu_cloud_last_synced_at', syncedAt);
    currentStatus = { syncing: false, lastSyncedAt: syncedAt, error: null };
    notifyListeners();
    return { ok: true, restoredCount: entries.length };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '復元エラー';
    currentStatus = { ...currentStatus, syncing: false, error: msg };
    notifyListeners();
    return { ok: false, restoredCount: 0, error: msg };
  }
}

export function scheduleAutoSync() {
  if (isApplyingRemote) return;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    void pushAllDataToCloud();
  }, 2000);
}

export function installAutoCloudSync() {
  if (isHookInstalled) return;
  isHookInstalled = true;

  const origSetItem = AsyncStorage.setItem.bind(AsyncStorage);
  const origMultiSet = AsyncStorage.multiSet.bind(AsyncStorage);
  const origRemoveItem = AsyncStorage.removeItem.bind(AsyncStorage);

  AsyncStorage.setItem = async (key: string, value: string, callback?: (error?: Error | null) => void) => {
    await origSetItem(key, value, callback);
    if (shouldSyncKey(key)) scheduleAutoSync();
  };

  AsyncStorage.multiSet = async (
    keyValuePairs: readonly [string, string][],
    callback?: (errors?: readonly (Error | null)[] | null) => void
  ) => {
    await origMultiSet(keyValuePairs, callback);
    if (keyValuePairs.some(([k]) => shouldSyncKey(k))) scheduleAutoSync();
  };

  AsyncStorage.removeItem = async (key: string, callback?: (error?: Error | null) => void) => {
    await origRemoveItem(key, callback);
    if (shouldSyncKey(key)) scheduleAutoSync();
  };

  void AsyncStorage.getItem('hennyu_cloud_last_synced_at').then((ts) => {
    if (ts) {
      currentStatus = { ...currentStatus, lastSyncedAt: ts };
      notifyListeners();
    }
  });
}