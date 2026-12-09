export interface LoginStreakData {
  streak: number;
  bestStreak: number;
  lastLoginDate: string; // 'YYYY-MM-DD'
}

export const LOGIN_STREAK_STORAGE_KEY = 'HENNYU_LOGIN_STREAK_V1';

export function parseLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateUpdatedStreak(
  currentData: LoginStreakData | null,
  todayStr = parseLocalDateKey()
): LoginStreakData {
  if (!currentData || !currentData.lastLoginDate) {
    return {
      streak: 1,
      bestStreak: 1,
      lastLoginDate: todayStr,
    };
  }

  if (currentData.lastLoginDate === todayStr) {
    return currentData;
  }

  const lastDate = new Date(currentData.lastLoginDate + 'T00:00:00');
  const todayDate = new Date(todayStr + 'T00:00:00');
  const diffTime = todayDate.getTime() - lastDate.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    const newStreak = currentData.streak + 1;
    return {
      streak: newStreak,
      bestStreak: Math.max(newStreak, currentData.bestStreak),
      lastLoginDate: todayStr,
    };
  } else if (diffDays > 1) {
    return {
      streak: 1,
      bestStreak: Math.max(1, currentData.bestStreak),
      lastLoginDate: todayStr,
    };
  } else {
    // 過去の日付などの異常系
    return currentData;
  }
}
