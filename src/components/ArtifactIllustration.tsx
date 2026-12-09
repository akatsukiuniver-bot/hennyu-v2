import React from 'react';
import Svg, {
  Circle,
  Rect,
  Path,
  Polygon,
  Line,
  G,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
} from 'react-native-svg';

export const OpenCodexBookIcon: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <Svg width={size} height={size} viewBox="0 0 64 64">
    <Defs>
      <LinearGradient id="coverGrad" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor="#7C2D12" />
        <Stop offset="1" stopColor="#451A03" />
      </LinearGradient>
      <LinearGradient id="pageLeft" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#FEF3C7" />
        <Stop offset="0.85" stopColor="#FDE68A" />
        <Stop offset="1" stopColor="#D97706" />
      </LinearGradient>
      <LinearGradient id="pageRight" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#D97706" />
        <Stop offset="0.15" stopColor="#FEF3C7" />
        <Stop offset="1" stopColor="#FDE68A" />
      </LinearGradient>
    </Defs>
    {/* 革表紙 */}
    <Path
      d="M4 16 C16 14, 26 16, 32 20 C38 16, 48 14, 60 16 L60 52 C48 49, 38 51, 32 55 C26 51, 16 49, 4 52 Z"
      fill="url(#coverGrad)"
      stroke="#F59E0B"
      strokeWidth="1.8"
    />
    {/* ページの厚み */}
    <Path
      d="M7 18 C17 16, 26 18, 32 22 C38 18, 47 16, 57 18 L57 49 C47 46, 38 48, 32 52 C26 48, 17 46, 7 49 Z"
      fill="#F59E0B"
    />
    {/* 左ページ */}
    <Path
      d="M8 15 C18 13, 27 15, 32 19 L32 49 C27 45, 18 43, 8 45 Z"
      fill="url(#pageLeft)"
    />
    {/* 右ページ */}
    <Path
      d="M56 15 C46 13, 37 15, 32 19 L32 49 C37 45, 46 43, 56 45 Z"
      fill="url(#pageRight)"
    />
    {/* 左ページの挿絵（魔法陣） */}
    <Circle cx="20" cy="28" r="5.5" fill="none" stroke="#B45309" strokeWidth="1.2" />
    <Polygon points="20,22.5 24.8,30.8 15.2,30.8" fill="none" stroke="#B45309" strokeWidth="1" />
    <Line x1="13" y1="37" x2="27" y2="37" stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" />
    {/* 右ページの文章ライン */}
    <Line x1="37" y1="23" x2="50" y2="22" stroke="#92400E" strokeWidth="1.3" strokeLinecap="round" />
    <Line x1="37" y1="28" x2="51" y2="27" stroke="#92400E" strokeWidth="1.3" strokeLinecap="round" />
    <Line x1="37" y1="33" x2="48" y2="32" stroke="#92400E" strokeWidth="1.3" strokeLinecap="round" />
    <Line x1="37" y1="38" x2="50" y2="37" stroke="#92400E" strokeWidth="1.3" strokeLinecap="round" />
    {/* 赤いしおり紐 */}
    <Path d="M32 20 L30 58 L33 55 L35 59 L32 20 Z" fill="#DC2626" />
  </Svg>
);

export const ArtifactIllustration: React.FC<{
  id: string;
  unlocked: boolean;
  size?: number;
}> = ({ id, unlocked, size = 64 }) => {
  if (!unlocked) {
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <RadialGradient id="sealBg" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#E2E8F0" />
            <Stop offset="1" stopColor="#CBD5E1" />
          </RadialGradient>
        </Defs>
        {/* 古代の封印円盤 */}
        <Circle cx="32" cy="32" r="26" fill="url(#sealBg)" stroke="#94A3B8" strokeWidth="1.8" strokeDasharray="4 2" />
        <Circle cx="32" cy="32" r="19" fill="none" stroke="#94A3B8" strokeWidth="1" />
        {/* 十字の鎖 */}
        <Line x1="10" y1="18" x2="54" y2="46" stroke="#64748B" strokeWidth="2.5" strokeDasharray="3 2" />
        <Line x1="54" y1="18" x2="10" y2="46" stroke="#64748B" strokeWidth="2.5" strokeDasharray="3 2" />
        {/* 中央の重厚な封印錠 */}
        <Path d="M25 28 V23 A7 7 0 0 1 39 23 V28" fill="none" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        <Rect x="21" y="27" width="22" height="17" rx="3.5" fill="#475569" stroke="#334155" strokeWidth="1.5" />
        <Circle cx="32" cy="34" r="2.2" fill="#F8FAFC" />
        <Path d="M32 35.5 L30.8 40 H33.2 Z" fill="#F8FAFC" />
      </Svg>
    );
  }

  switch (id) {
    case 'art_01': // テイラーの古代羅針盤
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Circle cx="32" cy="34" r="23" fill="#FEF3C7" stroke="#D97706" strokeWidth="3" />
          <Circle cx="32" cy="34" r="18" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.2" />
          <Circle cx="32" cy="10" r="3.5" fill="none" stroke="#D97706" strokeWidth="2.2" />
          <Polygon points="32,17 36,34 32,31 28,34" fill="#DC2626" />
          <Polygon points="32,51 36,34 32,37 28,34" fill="#1E3A8A" />
          <Polygon points="15,34 32,30 29,34 32,38" fill="#D97706" />
          <Polygon points="49,34 32,30 35,34 32,38" fill="#D97706" />
          <Circle cx="32" cy="34" r="3" fill="#F59E0B" stroke="#78350F" strokeWidth="1" />
        </Svg>
      );

    case 'art_02': // ロピタルの透視鏡
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <G transform="rotate(-35 32 32)">
            <Rect x="10" y="27" width="14" height="10" rx="2" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
            <Rect x="22" y="25" width="16" height="14" rx="2" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
            <Rect x="36" y="22" width="16" height="20" rx="3" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
            <Rect x="51" y="23" width="4" height="18" rx="1.5" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.2" />
          </G>
          <Circle cx="47" cy="17" r="4" fill="#BAE6FD" opacity="0.7" />
        </Svg>
      );

    case 'art_03': // 針葉樹林の微積分聖杖
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Line x1="16" y1="52" x2="46" y2="18" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <Path d="M40 16 C44 10, 54 12, 52 22 C50 28, 42 26, 44 20" fill="none" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
          <Polygon points="46,11 51,18 46,25 41,18" fill="#10B981" stroke="#047857" strokeWidth="1.5" />
          <Circle cx="46" cy="18" r="2.2" fill="#A7F3D0" />
          <Path d="M28 36 C24 32, 22 37, 26 39" fill="none" stroke="#059669" strokeWidth="2" />
        </Svg>
      );

    case 'art_04': // コーシーの収束水晶
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Polygon points="20,52 44,52 40,44 24,44" fill="#92400E" stroke="#78350F" strokeWidth="1.5" />
          <Circle cx="32" cy="28" r="18" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
          <Circle cx="32" cy="28" r="12" fill="none" stroke="#38BDF8" strokeWidth="1.2" strokeDasharray="3 2" />
          <Circle cx="32" cy="28" r="5" fill="#0EA5E9" />
          <Circle cx="26" cy="21" r="3" fill="#FFFFFF" opacity="0.85" />
        </Svg>
      );

    case 'art_05': // リーマン和の潮汐リュート
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <G transform="rotate(30 32 32)">
            <Path d="M22 34 C22 24, 42 24, 42 34 C42 46, 37 52, 32 52 C27 52, 22 46, 22 34 Z" fill="#D97706" stroke="#78350F" strokeWidth="1.8" />
            <Rect x="29.5" y="10" width="5" height="18" fill="#92400E" stroke="#78350F" strokeWidth="1.2" />
            <Circle cx="32" cy="36" r="5" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.2" />
            <Line x1="30.5" y1="12" x2="30.5" y2="46" stroke="#FEF3C7" strokeWidth="0.9" />
            <Line x1="32" y1="12" x2="32" y2="46" stroke="#FEF3C7" strokeWidth="0.9" />
            <Line x1="33.5" y1="12" x2="33.5" y2="46" stroke="#FEF3C7" strokeWidth="0.9" />
          </G>
        </Svg>
      );

    case 'art_06': // 深海王の広義積分トライデント
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Line x1="32" y1="12" x2="32" y2="56" stroke="#0284C7" strokeWidth="3.5" strokeLinecap="round" />
          <Path d="M20 14 V24 C20 30, 44 30, 44 24 V14" fill="none" stroke="#0EA5E9" strokeWidth="3" strokeLinecap="round" />
          <Polygon points="32,7 35,14 29,14" fill="#38BDF8" />
          <Polygon points="20,9 23,15 17,15" fill="#38BDF8" />
          <Polygon points="44,9 47,15 41,15" fill="#38BDF8" />
          <Circle cx="32" cy="28" r="3" fill="#FDE047" />
        </Svg>
      );

    case 'art_07': // ヤコビアンの星界プリズム
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Polygon points="32,10 52,48 12,48" fill="#E0E7FF" stroke="#4F46E5" strokeWidth="2.2" />
          <Polygon points="32,10 32,48 52,48" fill="#C7D2FE" opacity="0.7" />
          <Line x1="8" y1="32" x2="23" y2="30" stroke="#F8FAFC" strokeWidth="2.5" />
          <Line x1="41" y1="28" x2="56" y2="22" stroke="#EF4444" strokeWidth="2" />
          <Line x1="43" y1="32" x2="57" y2="31" stroke="#10B981" strokeWidth="2" />
          <Line x1="45" y1="36" x2="56" y2="40" stroke="#3B82F6" strokeWidth="2" />
        </Svg>
      );

    case 'art_08': // ラグランジュの未定乗数天秤
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Line x1="32" y1="14" x2="32" y2="52" stroke="#B45309" strokeWidth="3" />
          <Rect x="22" y="50" width="20" height="4" rx="2" fill="#92400E" />
          <Line x1="14" y1="22" x2="50" y2="22" stroke="#D97706" strokeWidth="2.8" strokeLinecap="round" />
          <Path d="M14 22 L9 36 H19 Z" fill="none" stroke="#78350F" strokeWidth="1.2" />
          <Path d="M8 36 C10 41, 18 41, 20 36 Z" fill="#F59E0B" />
          <Path d="M50 22 L45 36 H55 Z" fill="none" stroke="#78350F" strokeWidth="1.2" />
          <Path d="M44 36 C46 41, 54 41, 56 36 Z" fill="#F59E0B" />
          <Circle cx="32" cy="14" r="3" fill="#FBBF24" />
        </Svg>
      );

    case 'art_09': // オイラーの微分方程式魔導書
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Rect x="14" y="10" width="36" height="44" rx="4" fill="#312E81" stroke="#F59E0B" strokeWidth="2.5" />
          <Rect x="14" y="10" width="7" height="44" rx="2" fill="#1E1B4B" />
          <Circle cx="35" cy="32" r="10" fill="none" stroke="#FBBF24" strokeWidth="1.8" />
          <Polygon points="35,22 43,36 27,36" fill="none" stroke="#FDE047" strokeWidth="1.3" />
          <Circle cx="35" cy="32" r="2.5" fill="#F59E0B" />
        </Svg>
      );

    case 'art_10': // ガウスの掃き出し黄金鍵
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <G transform="rotate(-40 32 32)">
            <Circle cx="20" cy="32" r="9" fill="none" stroke="#D97706" strokeWidth="3.5" />
            <Circle cx="20" cy="32" r="4" fill="#FEF08A" />
            <Rect x="28" y="30" width="24" height="4" rx="1.5" fill="#F59E0B" />
            <Rect x="42" y="34" width="3.5" height="7" fill="#D97706" />
            <Rect x="48" y="34" width="3.5" height="9" fill="#D97706" />
          </G>
        </Svg>
      );

    case 'art_11': // 固有値と対角化の王冠
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Polygon points="12,44 15,20 25,31 32,16 39,31 49,20 52,44" fill="#F59E0B" stroke="#92400E" strokeWidth="2" strokeLinejoin="round" />
          <Rect x="12" y="43" width="40" height="6" rx="2" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
          <Circle cx="32" cy="35" r="3" fill="#EF4444" />
          <Circle cx="21" cy="37" r="2.2" fill="#3B82F6" />
          <Circle cx="43" cy="37" r="2.2" fill="#10B981" />
        </Svg>
      );

    case 'art_12': // ケイリー・ハミルトンの紋章盾
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Path d="M16 14 H48 V30 C48 42, 32 52, 32 52 C32 52, 16 42, 16 30 Z" fill="#1E3A8A" stroke="#F59E0B" strokeWidth="2.5" />
          <Line x1="32" y1="16" x2="32" y2="50" stroke="#FBBF24" strokeWidth="2" />
          <Line x1="18" y1="30" x2="46" y2="30" stroke="#FBBF24" strokeWidth="2" />
          <Circle cx="32" cy="30" r="5" fill="#F59E0B" />
        </Svg>
      );

    case 'art_13': // グラム・シュミットの直交灯火
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Rect x="22" y="14" width="20" height="4" rx="2" fill="#334155" />
          <Polygon points="24,18 40,18 43,44 21,44" fill="#FEF3C7" stroke="#475569" strokeWidth="2" />
          <Rect x="20" y="44" width="24" height="5" rx="2" fill="#334155" />
          <Path d="M32 23 C36 29, 36 36, 32 39 C28 36, 28 29, 32 23 Z" fill="#F97316" />
          <Path d="M32 28 C34 31, 34 35, 32 37 C30 35, 30 31, 32 28 Z" fill="#FDE047" />
        </Svg>
      );

    case 'art_14': // コーシー・リーマンの双子指輪
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Circle cx="26" cy="34" r="12" fill="none" stroke="#F59E0B" strokeWidth="3.5" />
          <Circle cx="38" cy="34" r="12" fill="none" stroke="#0EA5E9" strokeWidth="3.5" />
          <Polygon points="26,18 29,22 26,26 23,22" fill="#EF4444" />
          <Polygon points="38,18 41,22 38,26 35,22" fill="#38BDF8" />
        </Svg>
      );

    case 'art_15': // 留数定理の紅蓮宝珠
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Circle cx="32" cy="32" r="20" fill="#FEE2E2" stroke="#DC2626" strokeWidth="2.2" />
          <Circle cx="32" cy="32" r="14" fill="#EF4444" />
          <Circle cx="32" cy="32" r="7" fill="#991B1B" />
          <Circle cx="26" cy="24" r="3.5" fill="#FFFFFF" opacity="0.85" />
          <Circle cx="32" cy="32" r="18" fill="none" stroke="#FBBF24" strokeWidth="1.5" strokeDasharray="4 3" />
        </Svg>
      );

    case 'art_16': // フーリエ級数の天空ハープ
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Path d="M20 50 V14 C32 14, 38 22, 48 18 L42 50 Z" fill="none" stroke="#D97706" strokeWidth="3" strokeLinejoin="round" />
          <Rect x="16" y="48" width="30" height="4" rx="2" fill="#92400E" />
          <Line x1="25" y1="16" x2="25" y2="48" stroke="#38BDF8" strokeWidth="1.3" />
          <Line x1="30" y1="17" x2="30" y2="48" stroke="#38BDF8" strokeWidth="1.3" />
          <Line x1="35" y1="19" x2="35" y2="48" stroke="#38BDF8" strokeWidth="1.3" />
          <Line x1="40" y1="20" x2="40" y2="48" stroke="#38BDF8" strokeWidth="1.3" />
        </Svg>
      );

    case 'art_17': // ラプラス変換の次元時計
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Rect x="18" y="10" width="28" height="4" rx="2" fill="#92400E" />
          <Rect x="18" y="50" width="28" height="4" rx="2" fill="#92400E" />
          <Path d="M21 14 L32 32 L43 14 Z" fill="#DBEAFE" stroke="#D97706" strokeWidth="2" />
          <Path d="M21 50 L32 32 L43 50 Z" fill="#FDE68A" stroke="#D97706" strokeWidth="2" />
          <Polygon points="25,49 39,49 32,38" fill="#F59E0B" />
        </Svg>
      );

    case 'art_18': // 編入数学・全知の聖典『OMEGA』
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Circle cx="32" cy="32" r="24" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
          <Circle cx="32" cy="32" r="19" fill="none" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="3 2" />
          <Path
            d="M21 42 H27 L27 38 C23 36, 21 32, 22 27 C23 21, 28 18, 32 18 C36 18, 41 21, 42 27 C43 32, 41 36, 37 38 L37 42 H43"
            fill="none"
            stroke="#B45309"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
  }
};
