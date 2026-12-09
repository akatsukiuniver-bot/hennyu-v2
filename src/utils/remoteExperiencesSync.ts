import AsyncStorage from '@react-native-async-storage/async-storage';

const REMOTE_EXPERIENCES_CACHE_KEY = '@hennyu_remote_experiences_v1';

// GitHubリポジトリをpush後、ご自身のユーザー名/リポジトリ名に合わせて変更してください
// 例: 'https://raw.githubusercontent.com/your-username/hennyu-v2/main/public/latest-articles.json'
export const REMOTE_EXPERIENCES_JSON_URL =
  process.env.EXPO_PUBLIC_REMOTE_EXPERIENCES_URL || 'https://raw.githubusercontent.com/akatsukiuniver-bot/hennyu-v2/main/public/latest-articles.json';

export async function loadCachedRemoteExperiences(): Promise<any[]> {
  try {
    const raw = await AsyncStorage.getItem(REMOTE_EXPERIENCES_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function syncRemoteExperiences(): Promise<any[]> {
  const cached = await loadCachedRemoteExperiences();
  if (!REMOTE_EXPERIENCES_JSON_URL) {
    return cached;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${REMOTE_EXPERIENCES_JSON_URL}?t=${Date.now()}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return cached;
    const data = await res.json();
    const list = Array.isArray(data?.articles) ? data.articles : [];

    if (list.length > 0) {
      await AsyncStorage.setItem(REMOTE_EXPERIENCES_CACHE_KEY, JSON.stringify(list));
      return list;
    }
    return cached;
  } catch {
    return cached;
  }
}
