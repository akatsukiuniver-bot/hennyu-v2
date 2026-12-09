import { convertStylesToSoftDark } from './useAutoDarkStyles';

export function createAutoDarkStyleSheet<T extends Record<string, any>>(
  lightStyles: T,
  darkStartHour = 18,
  lightStartHour = 6
): T {
  const darkStyles = convertStylesToSoftDark(lightStyles);
  return new Proxy(lightStyles, {
    get(_target, prop: string) {
      const hour = new Date().getHours();
      const isDark = hour >= darkStartHour || hour < lightStartHour;
      const active = isDark ? darkStyles : lightStyles;
      return active[prop];
    },
  });
}