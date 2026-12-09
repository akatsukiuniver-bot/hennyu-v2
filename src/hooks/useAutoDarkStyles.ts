import { useMemo } from 'react';
import { useAutoTimeTheme } from './useAutoTimeTheme';

function getLuminance(hex: string): number | null {
  const clean = hex.trim().replace('#', '');
  if (clean.length !== 6 && clean.length !== 3) return null;
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return null;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// 昼のライト配色から切り替える濃紺ベースの夜間パレット
const PALETTE = {
  screenBg: '#0B1120',      // 画面ベース背景
  cardBg: '#1E293B',        // カード・タブバー
  elevatedBg: '#334155',    // 入力欄・サブパネル・チップ
  accentTintBg: '#243E42',  // ティール系バッジ背景
  border: '#334155',        // 境界線
  textPrimary: '#FFFFFF',   // メイン文字
  textSecondary: '#F1F5F9', // サブ文字
  textMuted: '#E2E8F0',     // 補足文字
  tealText: '#5EEAD4',      // ティールアクセント文字
};

function transformColor(val: unknown, role: 'bg' | 'text' | 'border'): unknown {
  if (typeof val !== 'string' || !val.startsWith('#')) return val;
  const upper = val.toUpperCase();

  if (role === 'bg') {
    if (upper === '#EAF4F2' || upper === '#E5F3F0' || upper === '#CCFBF1' || upper === '#ECFDF5' || upper === '#F0FDFA') {
      return PALETTE.accentTintBg;
    }
    const lum = getLuminance(upper);
    if (lum !== null && lum >= 220) {
      return lum >= 248 ? PALETTE.cardBg : PALETTE.screenBg;
    }
    return val;
  }

  if (role === 'border') {
    const lum = getLuminance(upper);
    if (lum !== null && lum >= 180) {
      return PALETTE.border;
    }
    return val;
  }

  if (role === 'text') {
    if (upper === '#174E47' || upper === '#0F766E' || upper === '#246D61' || upper === '#167A62' || upper === '#0D9488') {
      return PALETTE.tealText;
    }
    if (upper === '#F8FAFC') return PALETTE.textPrimary;
    if (upper === '#E2E8F0') return PALETTE.textSecondary;
    if (upper === '#CBD5E1') return PALETTE.textMuted;
    const lum = getLuminance(upper);
    // 濃紺・ダークグレー系の文字は漏れなく明るい白系に変換（「編入参考書 図書館」「募集要項 PDF」対策）
    if (lum !== null && lum <= 165) {
      if (lum <= 85) return PALETTE.textPrimary;
      if (lum <= 125) return PALETTE.textSecondary;
      return PALETTE.textMuted;
    }
    return val;
  }

  return val;
}

export function convertStylesToSoftDark<T extends Record<string, any>>(lightStyles: T): T {
  const converted: Record<string, any> = {};
  for (const key of Object.keys(lightStyles)) {
    const rule = lightStyles[key];
    if (!rule || typeof rule !== 'object') {
      converted[key] = rule;
      continue;
    }
    const nextRule: Record<string, any> = { ...rule };
    const isScreenContainer = /screen|container|root|wrapper|scroll|body|safearea|page/i.test(key)
      && !/card|modal|pill|chip|btn|button|badge|row|box|input|tab/i.test(key);

    if (nextRule.backgroundColor) {
      const lum = getLuminance(String(nextRule.backgroundColor));
      if (isScreenContainer && lum !== null && lum >= 220) {
        nextRule.backgroundColor = PALETTE.screenBg;
      } else {
        nextRule.backgroundColor = transformColor(nextRule.backgroundColor, 'bg');
      }
    }
    if (nextRule.color) {
      nextRule.color = transformColor(nextRule.color, 'text');
    }
    for (const bProp of [
      'borderColor',
      'borderTopColor',
      'borderBottomColor',
      'borderLeftColor',
      'borderRightColor',
    ]) {
      if (nextRule[bProp]) {
        nextRule[bProp] = transformColor(nextRule[bProp], 'border');
      }
    }
    converted[key] = nextRule;
  }
  return converted as T;
}

export function useAutoDarkStyles<T extends Record<string, any>>(
  lightStyles: T,
  darkStartHour = 18,
  lightStartHour = 6
): { styles: T; isDark: boolean } {
  const isDark = useAutoTimeTheme(darkStartHour, lightStartHour);

  const styles = useMemo(() => {
    if (!isDark) return lightStyles;
    return convertStylesToSoftDark(lightStyles);
  }, [isDark, lightStyles]);

  return { styles, isDark };
}