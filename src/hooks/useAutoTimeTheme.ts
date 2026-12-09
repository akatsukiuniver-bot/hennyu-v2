import { useCallback, useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

export function useAutoTimeTheme(darkStartHour = 18, lightStartHour = 6) {
  const checkIsDark = useCallback(() => {
    const hour = new Date().getHours();
    return hour >= darkStartHour || hour < lightStartHour;
  }, [darkStartHour, lightStartHour]);

  const [isDark, setIsDark] = useState<boolean>(checkIsDark);

  useEffect(() => {
    const timer = setInterval(() => {
      setIsDark(checkIsDark());
    }, 60 * 1000);

    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        setIsDark(checkIsDark());
      }
    });

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [checkIsDark]);

  return isDark;
}