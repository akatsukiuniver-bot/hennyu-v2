import { useEffect, useState, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  LoginStreakData,
  LOGIN_STREAK_STORAGE_KEY,
  parseLocalDateKey,
  calculateUpdatedStreak,
} from '../utils/loginStreak';

export function useLoginStreak() {
  const [streakData, setStreakData] = useState<LoginStreakData>({
    streak: 1,
    bestStreak: 1,
    lastLoginDate: parseLocalDateKey(),
  });
  const [isLoading, setIsLoading] = useState(true);

  const checkAndRecordLogin = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(LOGIN_STREAK_STORAGE_KEY);
      let existing: LoginStreakData | null = null;
      if (raw) {
        try {
          existing = JSON.parse(raw);
        } catch {
          existing = null;
        }
      }

      const todayStr = parseLocalDateKey();
      const updated = calculateUpdatedStreak(existing, todayStr);

      if (!existing || existing.streak !== updated.streak || existing.lastLoginDate !== updated.lastLoginDate || existing.bestStreak !== updated.bestStreak) {
        await AsyncStorage.setItem(LOGIN_STREAK_STORAGE_KEY, JSON.stringify(updated));
      }

      setStreakData(updated);
    } catch (error) {
      console.error('Failed to load or update login streak:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAndRecordLogin();

    const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
      if (status === 'active') {
        void checkAndRecordLogin();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [checkAndRecordLogin]);

  return {
    streak: streakData.streak,
    bestStreak: streakData.bestStreak,
    lastLoginDate: streakData.lastLoginDate,
    isLoading,
    refreshStreak: checkAndRecordLogin,
  };
}

