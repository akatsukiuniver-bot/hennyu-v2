import { createAutoDarkStyleSheet } from '../hooks/createAutoDarkStyleSheet';
import { useAutoTimeTheme } from '../hooks/useAutoTimeTheme';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { GestureResponderEvent } from 'react-native';

import zenpenArticles from '../data/zenpenArticles.json';
import noteArticles from '../data/noteArticles.json';
import onlineHennyuArticles from '../data/onlineHennyuArticles.json';
import otherArticles from '../data/otherArticles.json';
import { deduplicateExperiences } from '../data/experienceUtils';

export interface TargetUniEntry {
  university: string;
  faculty?: string;
}

export interface BookItem {
  id?: string;
  title: string;
  subject?: string;
  category?: string;
  level?: string;
  description?: string;
  comment?: string;
  url?: string;
  amazonUrl?: string;
  isbn?: string;
  imageUrl?: string;
  coverUrl?: string;
  keywords?: string[];
}

const rawLibraryArticles: any[] = [
  ...(Array.isArray(zenpenArticles) ? zenpenArticles.map(a => ({ ...a, source: a.source || 'ZENPEN' })) : []),
  ...(Array.isArray(noteArticles) ? noteArticles.map(a => ({ ...a, source: a.source || 'note' })) : []),
  ...(Array.isArray(onlineHennyuArticles) ? onlineHennyuArticles.map(a => ({ ...a, source: a.source || 'オンライン編入学院' })) : []),
  ...(Array.isArray(otherArticles) ? otherArticles.map(a => ({ ...a, source: a.source || 'その他' })) : []),
];

const ALL_PASSED_ARTICLES: any[] = deduplicateExperiences(rawLibraryArticles).filter((a) => a && a.isPassed !== false);

type SpineTemplate =
  | 'dainippon'
  | 'kaneko'
  | 'hosono'
  | 'morikita_navy'
  | 'morikita_green'
  | 'science_split'
  | 'science_ochre'
  | 'jakuten'
  | 'masema'
  | 'kinfre'
  | 'toeic_box'
  | 'standard';

interface RealisticSpineSpec {
  pattern: RegExp;
  template: SpineTemplate;
  shortTitle: string;
  topLabel?: string;
  topSubLabel?: string;
  masemaSubSeries?: string;
  hasBearIcon?: boolean;
  hasRevisionBox?: boolean;
  editionBadge?: string;
  editionBadgeBg?: string;
  authorLabel?: string;
  coAuthorLabel?: string;
  publisherName?: string;
  publisherCode?: string;
  publisherMark: string;
  topColor: string;
  bodyColor: string;
  bottomColor: string;
  textColor: string;
  topTextColor?: string;
  bottomTextColor?: string;
  width: number;
  height: number;
}

const REALISTIC_BOOK_SPECS: RealisticSpineSpec[] = [
  {
    pattern: /大学編入のための数学問題集/,
    template: 'dainippon',
    shortTitle: '大学編入のための数学問題集',
    publisherName: '大日本図書',
    publisherMark: '□',
    topColor: '#E5E7EB',
    bodyColor: '#E5E7EB',
    bottomColor: '#D1D5DB',
    textColor: '#1F2937',
    width: 46,
    height: 198,
  },
  {
    pattern: /編入数学徹底研究/,
    template: 'kaneko',
    shortTitle: '編入数学徹底研究',
    topLabel: '大学編入',
    topSubLabel: '試験対策',
    authorLabel: '桜井基晴 著',
    publisherName: '金子書房',
    publisherMark: 'K',
    topColor: '#1E40AF',
    bodyColor: '#F8FAFC',
    bottomColor: '#CBD5E1',
    textColor: '#0F172A',
    topTextColor: '#FFFFFF',
    bottomTextColor: '#1E293B',
    width: 50,
    height: 192,
  },
  {
    pattern: /編入数学過去問特訓/,
    template: 'kaneko',
    shortTitle: '編入数学過去問特訓',
    topLabel: '大学編入',
    topSubLabel: '試験対策',
    authorLabel: '桜井基晴 著',
    publisherName: '金子書房',
    publisherMark: 'K',
    topColor: '#1E40AF',
    bodyColor: '#F8FAFC',
    bottomColor: '#FACC15',
    textColor: '#0F172A',
    topTextColor: '#FFFFFF',
    bottomTextColor: '#1E293B',
    width: 52,
    height: 192,
  },
  {
    pattern: /細野.*確率/,
    template: 'hosono',
    shortTitle: '確率',
    topLabel: '細野真宏の',
    topSubLabel: 'よくわかる本',
    hasBearIcon: true,
    publisherName: '小学館',
    publisherMark: '小',
    topColor: '#DC2626',
    bodyColor: '#EA580C',
    bottomColor: '#B91C1C',
    textColor: '#1E293B',
    width: 39,
    height: 174,
  },
  {
    pattern: /細野.*微分積分/,
    template: 'hosono',
    shortTitle: '微分積分',
    topLabel: '細野真宏の',
    topSubLabel: 'よくわかる本',
    hasBearIcon: true,
    publisherName: '小学館',
    publisherMark: '小',
    topColor: '#0284C7',
    bodyColor: '#0EA5E9',
    bottomColor: '#0369A1',
    textColor: '#0F172A',
    width: 38,
    height: 174,
  },
  {
    pattern: /細野.*ベクトル/,
    template: 'hosono',
    shortTitle: 'ベクトル',
    topLabel: '細野真宏の',
    topSubLabel: 'よくわかる本',
    hasBearIcon: true,
    publisherName: '小学館',
    publisherMark: '小',
    topColor: '#16A34A',
    bodyColor: '#22C55E',
    bottomColor: '#15803D',
    textColor: '#0F172A',
    width: 37,
    height: 174,
  },
  {
    pattern: /複素関数.*一本道/,
    template: 'morikita_navy',
    shortTitle: '複素関数',
    topLabel: '工学系の',
    topSubLabel: '攻略への一本道',
    authorLabel: '板垣 正文 著',
    publisherCode: '0764',
    publisherMark: '森',
    topColor: '#1E3A8A',
    bodyColor: '#1E3A8A',
    bottomColor: '#0F172A',
    textColor: '#FFFFFF',
    width: 34,
    height: 186,
  },
  {
    pattern: /大学編入試験問題.*数学.*徹底/,
    template: 'morikita_green',
    shortTitle: 'ベクトル・行列',
    topSubLabel: '徹底演習',
    authorLabel: '林 義実 著',
    publisherCode: '0755',
    publisherMark: '森',
    topColor: '#15803D',
    bodyColor: '#15803D',
    bottomColor: '#F8FAFC',
    textColor: '#FDE047',
    width: 36,
    height: 188,
  },
  {
    pattern: /基礎物理学演習/,
    template: 'science_split',
    shortTitle: '基礎物理学演習Ⅱ',
    authorLabel: '永田一清 編',
    publisherName: 'サイエンス社',
    publisherMark: 'サ',
    topColor: '#E2E8F0',
    bodyColor: '#EAB308',
    bottomColor: '#EAB308',
    textColor: '#0F172A',
    width: 42,
    height: 186,
  },
  {
    pattern: /大学生の初等力学/,
    template: 'jakuten',
    shortTitle: '大学生の初等力学',
    topLabel: '弱点',
    topSubLabel: '克服',
    editionBadge: '改訂版',
    editionBadgeBg: '#0284C7',
    authorLabel: '石川裕 著',
    publisherName: '東京図書',
    publisherMark: '東',
    topColor: '#F8FAFC',
    bodyColor: '#FFFFFF',
    bottomColor: '#DC2626',
    textColor: '#0F172A',
    width: 50,
    height: 192,
  },
  {
    pattern: /大学生の電磁気学/,
    template: 'jakuten',
    shortTitle: '大学生の電磁気学',
    topLabel: '弱点',
    topSubLabel: '克服',
    authorLabel: '石川裕 著',
    publisherName: '東京図書',
    publisherMark: '東',
    topColor: '#F8FAFC',
    bodyColor: '#FFFFFF',
    bottomColor: '#DC2626',
    textColor: '#0F172A',
    width: 48,
    height: 192,
  },
  {
    pattern: /大学生の微積分/,
    template: 'jakuten',
    shortTitle: '大学生の微積分',
    topLabel: '弱点',
    topSubLabel: '克服',
    editionBadge: '改訂版',
    editionBadgeBg: '#2563EB',
    authorLabel: '江川博康 著',
    publisherName: '東京図書',
    publisherMark: '東',
    topColor: '#F8FAFC',
    bodyColor: '#FFFFFF',
    bottomColor: '#2563EB',
    textColor: '#0F172A',
    width: 48,
    height: 192,
  },
  {
    pattern: /大学生の線形代数/,
    template: 'jakuten',
    shortTitle: '大学生の線形代数',
    topLabel: '弱点',
    topSubLabel: '克服',
    editionBadge: '改訂版',
    editionBadgeBg: '#059669',
    authorLabel: '江川博康 著',
    publisherName: '東京図書',
    publisherMark: '東',
    topColor: '#F8FAFC',
    bodyColor: '#FFFFFF',
    bottomColor: '#059669',
    textColor: '#0F172A',
    width: 46,
    height: 192,
  },
  {
    pattern: /電磁気学演習/,
    template: 'science_ochre',
    shortTitle: '電磁気学演習［第３版］',
    authorLabel: '山村／北川 共著',
    publisherName: 'サイエンス社',
    publisherMark: 'サ',
    topColor: '#D97706',
    bodyColor: '#F59E0B',
    bottomColor: '#D97706',
    textColor: '#1E293B',
    width: 40,
    height: 186,
  },
  {
    pattern: /演習力学/,
    template: 'science_ochre',
    shortTitle: '演習力学',
    authorLabel: '今井功 著',
    publisherName: 'サイエンス社',
    publisherMark: 'サ',
    topColor: '#0284C7',
    bodyColor: '#38BDF8',
    bottomColor: '#0284C7',
    textColor: '#0F172A',
    width: 38,
    height: 184,
  },
  {
    pattern: /物理のエッセンス/,
    template: 'standard',
    shortTitle: '物理のエッセンス',
    topLabel: '河合塾',
    publisherMark: '河',
    topColor: '#DC2626',
    bodyColor: '#FEF2F2',
    bottomColor: '#B91C1C',
    textColor: '#7F1D1D',
    width: 32,
    height: 174,
  },
  {
    pattern: /名問の森/,
    template: 'standard',
    shortTitle: '名問の森 物理',
    topLabel: '河合塾',
    publisherMark: '河',
    topColor: '#15803D',
    bodyColor: '#F0FDF4',
    bottomColor: '#166534',
    textColor: '#14532D',
    width: 34,
    height: 174,
  },
  {
    pattern: /良問の風/,
    template: 'standard',
    shortTitle: '良問の風 物理',
    topLabel: '河合塾',
    publisherMark: '河',
    topColor: '#D97706',
    bodyColor: '#FFFBEB',
    bottomColor: '#B45309',
    textColor: '#78350F',
    width: 34,
    height: 174,
  },
  {
    pattern: /電磁気学キャンパス/,
    template: 'masema',
    shortTitle: '電磁気学',
    topLabel: '演習',
    masemaSubSeries: 'キャンパス・ゼミ',
    hasRevisionBox: true,
    coAuthorLabel: '高杉 豊',
    authorLabel: '馬場敬之',
    publisherMark: 'M',
    topColor: '#15803D',
    bodyColor: '#FFFFFF',
    bottomColor: '#FEF9C3',
    textColor: '#0F172A',
    width: 38,
    height: 188,
  },
  {
    pattern: /熱力学キャンパス/,
    template: 'masema',
    shortTitle: '熱力学',
    topLabel: 'スバラシク',
    topSubLabel: '実力がつく！',
    masemaSubSeries: 'キャンパス・ゼミ',
    hasRevisionBox: true,
    authorLabel: '馬場敬之',
    publisherMark: 'M',
    topColor: '#991B1B',
    bodyColor: '#FFFFFF',
    bottomColor: '#FEF9C3',
    textColor: '#0F172A',
    width: 38,
    height: 188,
  },
  {
    pattern: /力学キャンパス/,
    template: 'masema',
    shortTitle: '力学',
    topLabel: '演習',
    masemaSubSeries: 'キャンパス・ゼミ',
    hasRevisionBox: true,
    coAuthorLabel: '高杉 豊',
    authorLabel: '馬場敬之',
    publisherMark: 'M',
    topColor: '#B91C1C',
    bodyColor: '#FFFFFF',
    bottomColor: '#FEF9C3',
    textColor: '#0F172A',
    width: 38,
    height: 188,
  },
  {
    pattern: /線形代数キャンパス/,
    template: 'masema',
    shortTitle: '線形代数',
    topLabel: 'スバラシク',
    topSubLabel: '実力がつく！',
    masemaSubSeries: 'キャンパス・ゼミ',
    hasRevisionBox: true,
    authorLabel: '馬場敬之',
    publisherMark: 'M',
    topColor: '#0369A1',
    bodyColor: '#FFFFFF',
    bottomColor: '#FEF9C3',
    textColor: '#0F172A',
    width: 38,
    height: 188,
  },
  {
    pattern: /微分積分キャンパス/,
    template: 'masema',
    shortTitle: '微分積分',
    topLabel: 'スバラシク',
    topSubLabel: '実力がつく！',
    masemaSubSeries: 'キャンパス・ゼミ',
    hasRevisionBox: true,
    authorLabel: '馬場敬之',
    publisherMark: 'M',
    topColor: '#BE123C',
    bodyColor: '#FFFFFF',
    bottomColor: '#FEF9C3',
    textColor: '#0F172A',
    width: 38,
    height: 188,
  },
  {
    pattern: /常微分方程式キャンパス/,
    template: 'masema',
    shortTitle: '常微分方程式',
    topLabel: 'スバラシク',
    topSubLabel: '実力がつく！',
    masemaSubSeries: 'キャンパス・ゼミ',
    hasRevisionBox: true,
    authorLabel: '馬場敬之',
    publisherMark: 'M',
    topColor: '#047857',
    bodyColor: '#FFFFFF',
    bottomColor: '#FEF9C3',
    textColor: '#0F172A',
    width: 38,
    height: 188,
  },
  {
    pattern: /ベクトル解析キャンパス/,
    template: 'masema',
    shortTitle: 'ベクトル解析',
    topLabel: 'スバラシク',
    topSubLabel: '実力がつく！',
    masemaSubSeries: 'キャンパス・ゼミ',
    hasRevisionBox: true,
    authorLabel: '馬場敬之',
    publisherMark: 'M',
    topColor: '#6D28D9',
    bodyColor: '#FFFFFF',
    bottomColor: '#FEF9C3',
    textColor: '#0F172A',
    width: 38,
    height: 188,
  },
  {
    pattern: /複素関数キャンパス/,
    template: 'masema',
    shortTitle: '複素関数',
    topLabel: 'スバラシク',
    topSubLabel: '実力がつく！',
    masemaSubSeries: 'キャンパス・ゼミ',
    hasRevisionBox: true,
    authorLabel: '馬場敬之',
    publisherMark: 'M',
    topColor: '#4338CA',
    bodyColor: '#FFFFFF',
    bottomColor: '#FEF9C3',
    textColor: '#0F172A',
    width: 38,
    height: 188,
  },
  {
    pattern: /フーリエ解析キャンパス/,
    template: 'masema',
    shortTitle: 'フーリエ解析',
    topLabel: 'スバラシク',
    topSubLabel: '実力がつく！',
    masemaSubSeries: 'キャンパス・ゼミ',
    hasRevisionBox: true,
    authorLabel: '馬場敬之',
    publisherMark: 'M',
    topColor: '#B45309',
    bodyColor: '#FFFFFF',
    bottomColor: '#FEF9C3',
    textColor: '#0F172A',
    width: 38,
    height: 188,
  },
  {
    pattern: /確率統計キャンパス/,
    template: 'masema',
    shortTitle: '確率統計',
    topLabel: 'スバラシク',
    topSubLabel: '実力がつく！',
    masemaSubSeries: 'キャンパス・ゼミ',
    hasRevisionBox: true,
    authorLabel: '馬場敬之',
    publisherMark: 'M',
    topColor: '#0F766E',
    bodyColor: '#FFFFFF',
    bottomColor: '#FEF9C3',
    textColor: '#0F172A',
    width: 38,
    height: 188,
  },
  {
    pattern: /編入の線形代数/,
    template: 'kaneko',
    shortTitle: '編入の線形代数',
    topLabel: '大学編入',
    topSubLabel: '徹底対策',
    authorLabel: '浅野功義 著',
    publisherName: '共立出版',
    publisherMark: '共',
    topColor: '#0369A1',
    bodyColor: '#F0F9FF',
    bottomColor: '#0284C7',
    textColor: '#0C4A6E',
    bottomTextColor: '#FFFFFF',
    width: 38,
    height: 186,
  },
  {
    pattern: /編入の微分積分/,
    template: 'kaneko',
    shortTitle: '編入の微分積分',
    topLabel: '大学編入',
    topSubLabel: '徹底対策',
    authorLabel: '浅野功義 著',
    publisherName: '共立出版',
    publisherMark: '共',
    topColor: '#047857',
    bodyColor: '#ECFDF5',
    bottomColor: '#059669',
    textColor: '#064E3B',
    bottomTextColor: '#FFFFFF',
    width: 38,
    height: 186,
  },
  {
    pattern: /金のフレーズ/,
    template: 'standard',
    shortTitle: '金のフレーズ',
    topLabel: '出る単特急',
    publisherMark: '朝',
    topColor: '#18181B',
    bodyColor: '#18181B',
    bottomColor: '#EAB308',
    textColor: '#FDE047',
    bottomTextColor: '#18181B',
    width: 30,
    height: 154,
  },
  {
    pattern: /銀のフレーズ/,
    template: 'standard',
    shortTitle: '銀のフレーズ',
    topLabel: '出る単特急',
    publisherMark: '朝',
    topColor: '#334155',
    bodyColor: '#334155',
    bottomColor: '#CBD5E1',
    textColor: '#F8FAFC',
    bottomTextColor: '#1E293B',
    width: 30,
    height: 154,
  },
  {
    pattern: /出る1000|でる1000/,
    template: 'standard',
    shortTitle: '文法問題でる千問',
    topLabel: 'TOEIC',
    publisherMark: 'ア',
    topColor: '#B91C1C',
    bodyColor: '#FFFFFF',
    bottomColor: '#991B1B',
    textColor: '#991B1B',
    width: 52,
    height: 176,
  },
  {
    pattern: /公式.*問題集/,
    template: 'standard',
    shortTitle: '公式問題集',
    topLabel: 'TOEIC',
    publisherMark: 'II',
    topColor: '#0F766E',
    bodyColor: '#FFFFFF',
    bottomColor: '#115E59',
    textColor: '#115E59',
    width: 44,
    height: 198,
  },
  {
    pattern: /DUO|Duo/,
    template: 'standard',
    shortTitle: 'デュオ３・０',
    topLabel: '英単語',
    publisherMark: 'I',
    topColor: '#EA580C',
    bodyColor: '#FFF7ED',
    bottomColor: '#1E293B',
    textColor: '#9A3412',
    width: 42,
    height: 162,
  },
  {
    pattern: /ターゲット1900/,
    template: 'standard',
    shortTitle: 'ターゲット１９００',
    topLabel: '旺文社',
    publisherMark: '旺',
    topColor: '#1E3A8A',
    bodyColor: '#EFF6FF',
    bottomColor: '#1D4ED8',
    textColor: '#1E3A8A',
    width: 32,
    height: 156,
  },
  {
    pattern: /速読英単語/,
    template: 'standard',
    shortTitle: '速読英単語',
    topLabel: '必修編',
    publisherMark: 'Z',
    topColor: '#15803D',
    bodyColor: '#F0FDF4',
    bottomColor: '#166534',
    textColor: '#14532D',
    width: 34,
    height: 156,
  },
  {
    pattern: /システム英単語/,
    template: 'standard',
    shortTitle: 'システム英単語',
    topLabel: '駿台受験',
    publisherMark: '駿',
    topColor: '#1D4ED8',
    bodyColor: '#EFF6FF',
    bottomColor: '#1E3A8A',
    textColor: '#1E3A8A',
    width: 34,
    height: 156,
  },
  {
    pattern: /英文解釈の技術/,
    template: 'standard',
    shortTitle: '英文解釈の技術',
    topLabel: '大学受験',
    publisherMark: '桐',
    topColor: '#0369A1',
    bodyColor: '#F0F9FF',
    bottomColor: '#075985',
    textColor: '#0C4A6E',
    width: 36,
    height: 168,
  },
  {
    pattern: /有機化学演習/,
    template: 'standard',
    shortTitle: '有機化学演習',
    topLabel: '駿台受験',
    publisherMark: '駿',
    topColor: '#7E22CE',
    bodyColor: '#FAF5FF',
    bottomColor: '#581C87',
    textColor: '#581C87',
    width: 40,
    height: 174,
  },
  {
    pattern: /無機化学演習/,
    template: 'standard',
    shortTitle: '無機化学演習',
    topLabel: '駿台受験',
    publisherMark: '駿',
    topColor: '#0369A1',
    bodyColor: '#F0F9FF',
    bottomColor: '#075985',
    textColor: '#0C4A6E',
    width: 40,
    height: 174,
  },
  {
    pattern: /マクマリー/,
    template: 'standard',
    shortTitle: 'マクマリー有機化学',
    topLabel: '第９版',
    publisherMark: '東',
    topColor: '#9F1239',
    bodyColor: '#FFF1F2',
    bottomColor: '#881337',
    textColor: '#881337',
    width: 56,
    height: 200,
  },
];

function getContrastingTextColor(color: string): string {
  const hex = color.replace('#', '');
  if (!/^[\da-f]{6}$/i.test(hex)) return '#FFFFFF';
  const channels = [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const luminance = channels
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
  return luminance > 0.42 ? '#0F172A' : '#FFFFFF';
}

function getSpineSpec(book: BookItem): RealisticSpineSpec {
  const title = book.title || '';
  for (const spec of REALISTIC_BOOK_SPECS) {
    if (spec.pattern.test(title)) return spec;
  }
  const subj = book.subject || book.category || '数学';
  const clean = title
    .replace(/【.*?】|[.*?]|(.*?)|（.*?）/g, '')
    .split(/[:：]/)[0]
    .replace(/TOEICs*L&Rs*TESTs*/gi, '')
    .trim();

  if (subj === '物理') {
    return {
      pattern: /.*/,
      template: 'standard',
      shortTitle: clean,
      topLabel: '大学物理',
      publisherMark: '物',
      topColor: '#047857',
      bodyColor: '#ECFDF5',
      bottomColor: '#065F46',
      textColor: '#064E3B',
      width: 40,
      height: 176,
    };
  }
  if (subj.includes('英語') || subj.includes('TOEIC')) {
    return {
      pattern: /.*/,
      template: 'standard',
      shortTitle: clean,
      topLabel: '英語対策',
      publisherMark: '英',
      topColor: '#1E40AF',
      bodyColor: '#EFF6FF',
      bottomColor: '#1E3A8A',
      textColor: '#1E3A8A',
      width: 34,
      height: 162,
    };
  }
  if (subj === '化学') {
    return {
      pattern: /.*/,
      template: 'standard',
      shortTitle: clean,
      topLabel: '大学化学',
      publisherMark: '化',
      topColor: '#BE185D',
      bodyColor: '#FDF2F8',
      bottomColor: '#9D174D',
      textColor: '#831843',
      width: 42,
      height: 176,
    };
  }
  return {
    pattern: /.*/,
    template: 'standard',
    shortTitle: clean,
    topLabel: '編入数学',
    publisherMark: '数',
    topColor: '#1D4ED8',
    bodyColor: '#EFF6FF',
    bottomColor: '#1E40AF',
    textColor: '#1E3A8A',
    width: 40,
    height: 176,
  };
}

function getVerticalChars(raw: string, maxLen = 13): string[] {
  const cleaned = raw
    .replace(/s+/g, '')
    .replace(/[0-9]/g, (d) => String.fromCharCode(d.charCodeAt(0) + 0xfee0));
  const clipped = cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
  return clipped.split('').map((ch) => {
    if (ch === 'ー' || ch === '-' || ch === '－' || ch === '―') return '｜';
    if (ch === '(' || ch === '（' || ch === '［' || ch === '[') return '︵';
    if (ch === ')' || ch === '）' || ch === '］' || ch === ']') return '︶';
    return ch;
  });
}

const SPECIFIC_BOOK_RULES: { titleMatch: RegExp; exactPatterns: RegExp[] }[] = [
  { titleMatch: /編入数学徹底研究/, exactPatterns: [/編入数学徹底研究/, /徹底研究/] },
  { titleMatch: /編入数学過去問特訓/, exactPatterns: [/編入数学過去問特訓/, /過去問特訓/] },
  { titleMatch: /大学編入のための数学問題集/, exactPatterns: [/大学編入のための数学問題集/] },
  { titleMatch: /編入の線形代数/, exactPatterns: [/編入の線形代数/] },
  { titleMatch: /編入の微分積分/, exactPatterns: [/編入の微分積分/] },
  { titleMatch: /細野.*微分積分/, exactPatterns: [/細野.*微分積分/, /細野.*微積/] },
  { titleMatch: /細野.*ベクトル/, exactPatterns: [/細野.*ベクトル/] },
  { titleMatch: /細野.*確率/, exactPatterns: [/細野.*確率/] },
  { titleMatch: /線形代数キャンパス/, exactPatterns: [/線形代数キャンパス/, /マセマ.*線形代数/] },
  { titleMatch: /微分積分キャンパス/, exactPatterns: [/微分積分キャンパス/, /マセマ.*微分積分/, /マセマ.*微積/] },
  { titleMatch: /常微分方程式キャンパス/, exactPatterns: [/常微分方程式キャンパス/, /マセマ.*微分方程式/] },
  { titleMatch: /ベクトル解析キャンパス/, exactPatterns: [/ベクトル解析キャンパス/, /マセマ.*ベクトル解析/] },
  { titleMatch: /複素関数キャンパス/, exactPatterns: [/複素関数キャンパス/, /マセマ.*複素関数/] },
  { titleMatch: /フーリエ解析キャンパス/, exactPatterns: [/フーリエ解析キャンパス/, /マセマ.*フーリエ/] },
  { titleMatch: /確率統計キャンパス/, exactPatterns: [/確率統計キャンパス/, /マセマ.*確率統計/] },
  { titleMatch: /力学キャンパス/, exactPatterns: [/力学キャンパス/, /マセマ.*力学/] },
  { titleMatch: /電磁気学キャンパス/, exactPatterns: [/電磁気学キャンパス/, /マセマ.*電磁気/] },
  { titleMatch: /熱力学キャンパス/, exactPatterns: [/熱力学キャンパス/, /マセマ.*熱力学/] },
  { titleMatch: /大学生の微積分/, exactPatterns: [/弱点克服.*微積分/, /大学生の微積分/] },
  { titleMatch: /大学生の線形代数/, exactPatterns: [/弱点克服.*線形代数/, /大学生の線形代数/] },
  { titleMatch: /大学生の初等力学/, exactPatterns: [/弱点克服.*初等力学/, /大学生の初等力学/] },
  { titleMatch: /大学生の電磁気学/, exactPatterns: [/弱点克服.*電磁気/, /大学生の電磁気学/] },
  { titleMatch: /基礎物理学演習/, exactPatterns: [/基礎物理学演習/] },
  { titleMatch: /演習力学/, exactPatterns: [/演習力学/] },
  { titleMatch: /電磁気学演習/, exactPatterns: [/電磁気学演習/] },
  { titleMatch: /金のフレーズ/, exactPatterns: [/金のフレーズ/, /金フレ/] },
  { titleMatch: /銀のフレーズ/, exactPatterns: [/銀のフレーズ/, /銀フレ/] },
  { titleMatch: /出る1000|でる1000/, exactPatterns: [/出る1000/, /でる1000/, /文法問題でる1000/] },
  { titleMatch: /公式.*問題集/, exactPatterns: [/TOEIC.*公式問題集/, /公式TOEIC/] },
  { titleMatch: /DUO|Duo/, exactPatterns: [/DUOs*3.0/i, /DUO/i] },
  { titleMatch: /速読英単語/, exactPatterns: [/速読英単語/, /速単/] },
  { titleMatch: /システム英単語/, exactPatterns: [/システム英単語/, /シス単/] },
  { titleMatch: /キクタン/, exactPatterns: [/キクタン/] },
  { titleMatch: /有機化学演習/, exactPatterns: [/有機化学演習/] },
  { titleMatch: /無機化学演習/, exactPatterns: [/無機化学演習/] },
  { titleMatch: /マクマリー/, exactPatterns: [/マクマリー/] },
  { titleMatch: /材料力学/, exactPatterns: [/材料力学/] },
  { titleMatch: /機械力学/, exactPatterns: [/機械力学/] },
  { titleMatch: /流体力学/, exactPatterns: [/流体力学/] },
  { titleMatch: /電気回路/, exactPatterns: [/電気回路/] },
  { titleMatch: /電子回路/, exactPatterns: [/電子回路/] },
];

function buildMatchers(book: BookItem): RegExp[] {
  for (const rule of SPECIFIC_BOOK_RULES) {
    if (rule.titleMatch.test(book.title)) return rule.exactPatterns;
  }
  const core = book.title
    .replace(/【.*?】|[.*?]|(.*?)|（.*?）/g, '')
    .split(/[:：]/)[0]
    .trim();
  if (core.length >= 5) {
    const esc = core.replace(/[.*+?^${}()|[]\\]/g, '\\$&');
    return [new RegExp(esc)];
  }
  return [];
}

// OpenBD API（書名一致検証付き）＋ 実物装丁再現カバー
const verifiedCoverCache = new Map<string, string | null>();

function toHttpsUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  if (raw.startsWith('https://')) return raw;
  if (raw.startsWith('http://')) return 'https://' + raw.slice(7);
  return null;
}

function normalizeBookName(s: string): string {
  return s
    .replace(/【.*?】|[.*?]|(.*?)|（.*?）/g, '')
    .split(/[:：]/)[0]
    .replace(/s+/g, '')
    .trim();
}

const DetailedRealisticCover: React.FC<{
  book: BookItem;
  spec: RealisticSpineSpec;
}> = ({ book, spec }) => {
  if (spec.template === 'kaneko') {
    const isKako = /過去問特訓/.test(book.title);
    return (
      <View style={[styles.artBookWrap, { backgroundColor: ((new Date().getHours() >= 18 || new Date().getHours() < 6) ? '#1E293B' : '#FFFFFF'), borderColor: '#1E3A8A' }]}>
        <View style={styles.artBookSpineEdge} />
        <View style={styles.kinseiHeaderBar}>
          <Text style={styles.kinseiHeaderSmall}>大学編入試験対策</Text>
        </View>
        <View style={styles.kinseiMathGrid}>
          <Text style={styles.kinseiFormulaWatermark}>∫ f(x)dx = F(b) − F(a)</Text>
          <Text style={styles.kinseiFormulaWatermark}>det(A − λI) = 0</Text>
        </View>
        <View style={styles.kinseiTitleBox}>
          <Text style={styles.kinseiMainTitle}>
            {isKako ? '編入数学\n過去問特訓' : '編入数学\n徹底研究'}
          </Text>
          <View style={[styles.kinseiAccentRibbon, { backgroundColor: isKako ? '#FACC15' : '#2563EB' }]}>
            <Text style={[styles.kinseiAccentText, { color: isKako ? '#1E293B' : '#FFFFFF' }]}>
              {isKako ? '入試問題による徹底演習' : '頻出問題と過去問題の演習'}
            </Text>
          </View>
        </View>
        <View style={[styles.kinseiFooter, { backgroundColor: spec.bottomColor }]}>
          <Text style={styles.kinseiAuthor}>{spec.authorLabel || '桜井基晴 著'}</Text>
          <View style={styles.kinseiPubBadge}>
            <Text style={styles.kinseiPubText}>{spec.publisherName || '金子書房'}</Text>
          </View>
        </View>
      </View>
    );
  }

  if (spec.template === 'masema') {
    const masemaTextColor = getContrastingTextColor(spec.topColor);
    return (
      <View style={[styles.artBookWrap, { backgroundColor: ((new Date().getHours() >= 18 || new Date().getHours() < 6) ? '#1E293B' : '#FFFFFF'), borderColor: spec.topColor }]}>
        <View style={styles.artBookSpineEdge} />
        <View style={[styles.masemaTopBanner, { backgroundColor: spec.topColor }]}>
          <Text style={[styles.masemaCatch, { color: masemaTextColor }]}>
            {spec.topLabel === '演習' ? 'スバラシク実力がつくと評判の' : 'スバラシク実力がつくと評判の'}
          </Text>
        </View>
        <View style={styles.masemaYellowLine} />
        <View style={[styles.masemaBody, { backgroundColor: spec.topColor }]}>
          <Text style={[styles.masemaMainTitle, { color: masemaTextColor }]}>
            {spec.topLabel === '演習' ? `演習 ${spec.shortTitle}` : spec.shortTitle}
          </Text>
          <View style={styles.masemaSubPill}>
            <Text style={styles.masemaSubPillText}>キャンパス・ゼミ</Text>
          </View>
        </View>
        <View style={styles.masemaFooter}>
          <Text style={styles.masemaAuthor}>{spec.authorLabel || '馬場 敬之 著'}</Text>
          <Text style={styles.masemaLogo}>マセマ</Text>
        </View>
      </View>
    );
  }

  if (spec.template === 'jakuten') {
    return (
      <View style={[styles.artBookWrap, { backgroundColor: ((new Date().getHours() >= 18 || new Date().getHours() < 6) ? '#1E293B' : '#FFFFFF'), borderColor: spec.bottomColor }]}>
        <View style={styles.artBookSpineEdge} />
        <View style={styles.jakutenTop}>
          <Text style={[styles.jakutenSeries, { color: spec.bottomColor }]}>弱点克服シリーズ</Text>
          {spec.editionBadge ? (
            <View style={[styles.jakutenCircleBadge, { backgroundColor: spec.editionBadgeBg || '#0284C7' }]}>
              <Text style={styles.jakutenCircleText}>{spec.editionBadge}</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.jakutenCenter}>
          <Text style={styles.jakutenTitle}>{spec.shortTitle}</Text>
          <View style={[styles.jakutenDivider, { backgroundColor: spec.bottomColor }]} />
          <Text style={styles.jakutenSub}>基本事項の整理と問題演習</Text>
        </View>
        <View style={[styles.jakutenBottomBand, { backgroundColor: spec.bottomColor }]}>
          <Text style={styles.jakutenAuthor}>{spec.authorLabel || '東京図書'}</Text>
        </View>
      </View>
    );
  }

  if (spec.template === 'hosono') {
    return (
      <View style={[styles.artBookWrap, { backgroundColor: spec.bodyColor, borderColor: spec.bottomColor }]}>
        <View style={styles.artBookSpineEdge} />
        <View style={styles.hosonoTop}>
          <View style={styles.bearFace}>
            <View style={styles.bearEarLeft} />
            <View style={styles.bearEarRight} />
            <Text style={styles.bearEyes}>・ω・</Text>
          </View>
          <Text style={styles.hosonoSeries}>細野真宏の</Text>
        </View>
        <View style={styles.hosonoCenter}>
          <Text style={styles.hosonoMain}>{spec.shortTitle}</Text>
          <Text style={styles.hosonoSub}>が本当によくわかる本</Text>
        </View>
        <View style={[styles.hosonoBottom, { backgroundColor: spec.bottomColor }]}>
          <Text style={styles.hosonoPub}>小学館</Text>
        </View>
      </View>
    );
  }

  if (spec.template === 'kinfre') {
    const isSilver = /銀のフレーズ/.test(book.title);
    const accent = isSilver ? '#E2E8F0' : '#FACC15';
    return (
      <View style={[styles.artBookWrap, { backgroundColor: '#18181B', borderColor: accent }]}>
        <View style={styles.artBookSpineEdge} />
        <View style={styles.kinfreTop}>
          <Text style={styles.kinfreToeic}>TOEIC L&R TEST</Text>
          <View style={[styles.kinfreTag, { backgroundColor: accent }]}>
            <Text style={styles.kinfreTagText}>出る単特急</Text>
          </View>
        </View>
        <View style={styles.kinfreCenter}>
          <Text style={[styles.kinfreBigKanji, { color: accent }]}>
            {isSilver ? '銀' : '金'}
          </Text>
          <Text style={[styles.kinfreSubTitle, { color: accent }]}>のフレーズ</Text>
        </View>
        <View style={[styles.kinfreBottom, { borderTopColor: accent }]}>
          <Text style={styles.kinfreAuthor}>TEX加藤 著</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.artBookWrap, { backgroundColor: spec.bodyColor, borderColor: spec.topColor }]}>
      <View style={styles.artBookSpineEdge} />
      <View style={[styles.miniCoverBandTop, { backgroundColor: spec.topColor }]}>
        <Text style={[styles.miniCoverBandTopText, { color: spec.topTextColor || '#FFFFFF' }]}>
          {spec.topLabel || spec.publisherName || '大学編入試験対策'}
        </Text>
      </View>
      <View style={styles.miniCoverCenter}>
        <Text style={[styles.miniCoverTitle, { color: spec.textColor }]} numberOfLines={4}>
          {spec.shortTitle}
        </Text>
      </View>
      <View style={[styles.miniCoverBandBottom, { backgroundColor: spec.bottomColor }]}>
        <Text style={[styles.miniCoverBandBottomText, { color: spec.bottomTextColor || '#FFFFFF' }]}>
          {spec.authorLabel || spec.publisherName || book.subject || '参考書'}
        </Text>
      </View>
    </View>
  );
};

const RealBookCoverPreview: React.FC<{
  book: BookItem;
  spec: RealisticSpineSpec;
}> = ({ book, spec }) => {
  const directUri = toHttpsUrl(book.imageUrl) || toHttpsUrl(book.coverUrl);
  const photoKey = `${book.title}|${directUri || ''}`;
  const [photoState, setPhotoState] = useState<{
    key: string;
    uri: string | null;
    failed: boolean;
  }>(() => ({
    key: photoKey,
    uri: directUri || verifiedCoverCache.get(book.title) || null,
    failed: false,
  }));
  const currentPhotoState =
    photoState.key === photoKey
      ? photoState
      : {
          key: photoKey,
          uri: directUri || verifiedCoverCache.get(book.title) || null,
          failed: false,
        };

  useEffect(() => {
    if (directUri || verifiedCoverCache.has(book.title)) return;

    let cancelled = false;
    (async () => {
      const cleanIsbn = book.isbn
        ? String(book.isbn).replace(/[^0-9Xx]/g, '')
        : '';
      if (cleanIsbn.length === 10 || cleanIsbn.length === 13) {
        try {
          const res = await fetch(`https://api.openbd.jp/v1/get?isbn=${cleanIsbn}`);
          const json = await res.json();
          const summary = json?.[0]?.summary;
          const apiTitle = normalizeBookName(summary?.title || '');
          const targetTitle = normalizeBookName(book.title);
          const cover = toHttpsUrl(summary?.cover);

          if (
            cover &&
            apiTitle &&
            targetTitle &&
            (apiTitle.includes(targetTitle.slice(0, 6)) ||
              targetTitle.includes(apiTitle.slice(0, 6)))
          ) {
            verifiedCoverCache.set(book.title, cover);
            if (!cancelled) {
              setPhotoState({ key: photoKey, uri: cover, failed: false });
            }
            return;
          }
        } catch {}
      }
      verifiedCoverCache.set(book.title, null);
    })();

    return () => {
      cancelled = true;
    };
  }, [book, directUri, photoKey]);

  return (
    <View style={styles.coverStage}>
      <DetailedRealisticCover book={book} spec={spec} />
      {currentPhotoState.uri && !currentPhotoState.failed ? (
        <Image
          source={{ uri: currentPhotoState.uri }}
          style={styles.realCoverOverlayImg}
          resizeMode="cover"
          onError={() =>
            setPhotoState((previous) =>
              previous.key === photoKey ? { ...previous, failed: true } : previous
            )
          }
        />
      ) : null}
    </View>
  );
};

// 縦書き文字カラムヘルパー
const VerticalCharColumn: React.FC<{
  text: string;
  color: string;
  fontSize: number;
  lineHeight?: number;
  maxLen?: number;
  bold?: boolean;
  outlinedWhite?: boolean;
}> = ({
  text,
  color,
  fontSize,
  lineHeight,
  maxLen = 14,
  bold = true,
  outlinedWhite = false,
}) => {
  const chars = useMemo(() => getVerticalChars(text, maxLen), [text, maxLen]);
  return (
    <View style={{ alignItems: 'center' }}>
      {chars.map((ch, i) => (
        <Text
          key={`vc_${i}`}
          style={[
            {
              color,
              fontSize,
              lineHeight: lineHeight ?? fontSize + 0.6,
              fontWeight: bold ? '900' : '700',
              textAlign: 'center',
            },
            outlinedWhite && styles.whiteOutlinedChar,
          ]}
        >
          {ch}
        </Text>
      ))}
    </View>
  );
};

// 実物写真レベルのリアル背表紙コンポーネント
const RealisticSpineBook: React.FC<{
  book: BookItem;
  isSelected: boolean;
  leanRight?: boolean;
  isDarkTheme: boolean;
  onPress: (book: BookItem) => void;
}> = ({ book, isSelected, leanRight = false, isDarkTheme, onPress }) => {
  const spec = useMemo(() => getSpineSpec(book), [book]);
  const [liftAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(liftAnim, {
      toValue: isSelected ? 1 : 0,
      useNativeDriver: true,
      friction: 6,
      tension: 120,
    }).start();
  }, [isSelected, liftAnim]);

  const translateY = liftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -14],
  });

  const renderInnerSpine = () => {
    // 1. 大日本図書（大学編入のための数学問題集）
    if (spec.template === 'dainippon') {
      return (
        <View style={[styles.fullSpineFill, { backgroundColor: spec.bodyColor }]}>
          <View style={styles.spineMiddleArea}>
            <VerticalCharColumn
              text={spec.shortTitle}
              color="#1F2937"
              fontSize={9.0}
              lineHeight={9.6}
              maxLen={13}
            />
          </View>
          <View style={styles.dainipponFooter}>
            <VerticalCharColumn
              text="大日本図書"
              color="#374151"
              fontSize={5.8}
              lineHeight={6.4}
              maxLen={5}
            />
            <View style={styles.dainipponSquare} />
          </View>
        </View>
      );
    }

    // 2. 金子書房（編入数学徹底研究・過去問特訓）
    if (spec.template === 'kaneko') {
      return (
        <View style={[styles.fullSpineFill, { backgroundColor: spec.bodyColor }]}>
          <View style={[styles.kanekoTopBlue, { backgroundColor: spec.topColor }]}>
            <View style={styles.twoColVertical}>
              <VerticalCharColumn
                text={spec.topSubLabel || '試験対策'}
                color="#FFFFFF"
                fontSize={5.6}
                lineHeight={6.0}
                maxLen={4}
              />
              <VerticalCharColumn
                text={spec.topLabel || '大学編入'}
                color="#FFFFFF"
                fontSize={5.6}
                lineHeight={6.0}
                maxLen={4}
              />
            </View>
          </View>

          <View style={styles.spineMiddleArea}>
            <VerticalCharColumn
              text={spec.shortTitle}
              color={spec.textColor}
              fontSize={8.8}
              lineHeight={9.4}
              maxLen={9}
            />
          </View>

          <View style={[styles.kanekoBottomBand, { backgroundColor: spec.bottomColor }]}>
            {spec.authorLabel ? (
              <VerticalCharColumn
                text={spec.authorLabel}
                color={spec.bottomTextColor || '#1E293B'}
                fontSize={5.6}
                lineHeight={6.0}
                maxLen={6}
              />
            ) : null}
            <View style={styles.kanekoKBox}>
              <Text style={styles.kanekoKChar}>{spec.publisherMark}</Text>
            </View>
            <Text style={styles.kanekoPubTiny}>{spec.publisherName || '金子書房'}</Text>
          </View>
        </View>
      );
    }

    // 3. 細野シリーズ（天にクマ・鮮やかな朱色背表紙・白縁取り文字・小学館）
    if (spec.template === 'hosono') {
      return (
        <View style={[styles.fullSpineFill, { backgroundColor: spec.bodyColor }]}>
          <View style={styles.spineBearHead}>
            <View style={styles.spineBearEarL} />
            <View style={styles.spineBearEarR} />
            <Text style={styles.spineBearFaceText}>・ω・</Text>
          </View>

          <View style={styles.spineMiddleArea}>
            <VerticalCharColumn
              text={spec.topLabel || '細野真宏の'}
              color="#FFFFFF"
              fontSize={6.0}
              lineHeight={6.4}
              maxLen={6}
            />
            <View style={{ marginVertical: 2 }}>
              <VerticalCharColumn
                text={spec.shortTitle}
                color="#1E293B"
                fontSize={10.4}
                lineHeight={11.0}
                maxLen={4}
                outlinedWhite
              />
            </View>
            <VerticalCharColumn
              text={spec.topSubLabel || 'よくわかる本'}
              color="#1E293B"
              fontSize={5.8}
              lineHeight={6.2}
              maxLen={6}
              outlinedWhite
            />
          </View>

          <View style={[styles.hosonoFooter, { backgroundColor: spec.bottomColor }]}>
            <Text style={styles.hosonoFooterText}>小学館</Text>
          </View>
        </View>
      );
    }

    // 4. 森北出版・濃紺（複素関数攻略への一本道）
    if (spec.template === 'morikita_navy') {
      return (
        <View style={[styles.fullSpineFill, { backgroundColor: spec.bodyColor }]}>
          <View style={styles.spineMiddleArea}>
            <VerticalCharColumn
              text={spec.topLabel || '工学系の'}
              color="#E2E8F0"
              fontSize={5.5}
              lineHeight={5.8}
              maxLen={4}
              bold={false}
            />
            <View style={styles.whiteInverseBox}>
              <VerticalCharColumn
                text={spec.shortTitle}
                color="#1E3A8A"
                fontSize={7.4}
                lineHeight={7.8}
                maxLen={4}
              />
            </View>
            <VerticalCharColumn
              text={spec.topSubLabel || '攻略への一本道'}
              color="#FFFFFF"
              fontSize={6.5}
              lineHeight={6.9}
              maxLen={7}
            />
          </View>

          <View style={styles.morikitaBottom}>
            {spec.authorLabel ? (
              <VerticalCharColumn
                text={spec.authorLabel}
                color="#E2E8F0"
                fontSize={5.4}
                lineHeight={5.7}
                maxLen={6}
              />
            ) : null}
            <View style={styles.morikitaCircle}>
              <Text style={styles.morikitaCircleChar}>Φ</Text>
            </View>
            {spec.publisherCode ? (
              <Text style={styles.morikitaCodeText}>{spec.publisherCode}</Text>
            ) : null}
          </View>
        </View>
      );
    }

    // 5. 森北出版・深緑（大学編入試験問題 徹底演習）
    if (spec.template === 'morikita_green') {
      return (
        <View style={[styles.fullSpineFill, { backgroundColor: spec.bodyColor }]}>
          <View style={styles.spineMiddleArea}>
            <VerticalCharColumn
              text={spec.shortTitle}
              color="#FDE047"
              fontSize={7.2}
              lineHeight={7.6}
              maxLen={7}
            />
            <View style={styles.greenOutlineTag}>
              <VerticalCharColumn
                text={spec.topSubLabel || '徹底演習'}
                color="#FFFFFF"
                fontSize={7.0}
                lineHeight={7.4}
                maxLen={4}
              />
            </View>
            {spec.authorLabel ? (
              <View style={{ marginTop: 2 }}>
                <VerticalCharColumn
                  text={spec.authorLabel}
                  color="#DCFCE7"
                  fontSize={5.4}
                  lineHeight={5.8}
                  maxLen={5}
                />
              </View>
            ) : null}
          </View>

          <View style={styles.morikitaWhiteFooter}>
            <View style={[styles.morikitaCircle, { borderColor: '#15803D' }]}>
              <Text style={[styles.morikitaCircleChar, { color: '#15803D' }]}>Φ</Text>
            </View>
            <Text style={[styles.morikitaCodeText, { color: '#15803D' }]}>
              {spec.publisherCode || '0755'}
            </Text>
          </View>
        </View>
      );
    }

    // 6. サイエンス社・上下2色分割（基礎物理学演習Ⅱ）
    if (spec.template === 'science_split') {
      return (
        <View style={styles.fullSpineFill}>
          <View style={styles.scienceGreyTop}>
            <VerticalCharColumn
              text={spec.authorLabel || '永田一清 編'}
              color="#1E293B"
              fontSize={6.2}
              lineHeight={6.6}
              maxLen={6}
            />
          </View>
          <View style={styles.scienceYellowBottom}>
            <VerticalCharColumn
              text={spec.shortTitle}
              color="#0F172A"
              fontSize={8.8}
              lineHeight={9.4}
              maxLen={9}
            />
            <Text style={styles.sciencePubTiny}>サイエンス社</Text>
          </View>
        </View>
      );
    }

    // 7. 弱点克服シリーズ（四角枠「弱点/克服」＋青丸「改訂版」＋赤帯「石川裕 著」＋東京図書）
    if (spec.template === 'jakuten') {
      return (
        <View style={[styles.fullSpineFill, { backgroundColor: isDarkTheme ? '#1E293B' : '#FFFFFF' }]}>
          <View style={styles.jakutenSpineTop}>
            <View style={[styles.jakutenSquareBox, { borderColor: spec.bottomColor }]}>
              <View style={styles.twoColVertical}>
                <VerticalCharColumn
                  text={spec.topSubLabel || '克服'}
                  color={spec.bottomColor}
                  fontSize={5.5}
                  lineHeight={5.8}
                  maxLen={2}
                />
                <VerticalCharColumn
                  text={spec.topLabel || '弱点'}
                  color={spec.bottomColor}
                  fontSize={5.5}
                  lineHeight={5.8}
                  maxLen={2}
                />
              </View>
            </View>
          </View>

          <View style={styles.spineMiddleArea}>
            <VerticalCharColumn
              text={spec.shortTitle}
              color={isDarkTheme ? '#FFFFFF' : '#0F172A'}
              fontSize={8.8}
              lineHeight={9.3}
              maxLen={8}
            />
            {spec.editionBadge ? (
              <View
                style={[
                  styles.jakutenBluePill,
                  { backgroundColor: spec.editionBadgeBg || '#0284C7' },
                ]}
              >
                <Text style={styles.jakutenBluePillText}>{spec.editionBadge}</Text>
              </View>
            ) : null}
          </View>

          <View style={[styles.jakutenRedBand, { backgroundColor: spec.bottomColor }]}>
            {spec.authorLabel ? (
              <VerticalCharColumn
                text={spec.authorLabel}
                color="#FFFFFF"
                fontSize={6.0}
                lineHeight={6.4}
                maxLen={5}
              />
            ) : null}
            <View style={styles.tokyoToshoIcon}>
              <Text style={[styles.tokyoToshoChar, { color: spec.bottomColor }]}>本</Text>
            </View>
            <Text style={styles.tokyoToshoText}>東京図書</Text>
          </View>
        </View>
      );
    }

    // 8. サイエンス社・山吹色（電磁気学演習［第3版］）
    if (spec.template === 'science_ochre') {
      return (
        <View style={[styles.fullSpineFill, { backgroundColor: spec.bodyColor }]}>
          <View style={styles.spineMiddleArea}>
            {spec.authorLabel ? (
              <View style={{ marginBottom: 3 }}>
                <VerticalCharColumn
                  text={spec.authorLabel}
                  color="#1E293B"
                  fontSize={5.6}
                  lineHeight={6.0}
                  maxLen={7}
                  bold={false}
                />
              </View>
            ) : null}
            <VerticalCharColumn
              text={spec.shortTitle}
              color="#0F172A"
              fontSize={8.0}
              lineHeight={8.5}
              maxLen={11}
            />
          </View>
          <View style={styles.ochreFooter}>
            <Text style={styles.sciencePubTiny}>サイエンス社</Text>
          </View>
        </View>
      );
    }

    // 9. マセマ（上下帯と中央の縦幅を完全調整し、1文字も重ならず全文字表示）
    if (spec.template === 'masema') {
      const titleLen = spec.shortTitle.length;
      const titleSize = titleLen >= 6 ? 6.4 : titleLen === 5 ? 7.0 : 7.8;
      const masemaTextColor = getContrastingTextColor(spec.topColor);
      return (
        <View style={[styles.fullSpineFill, { backgroundColor: spec.topColor }]}>
          <View style={[styles.masemaSpineTop, { backgroundColor: spec.topColor }]}>
            {spec.topSubLabel ? (
              <View style={styles.twoColVertical}>
                <VerticalCharColumn
                  text="実力がつく"
                  color={masemaTextColor}
                  fontSize={4.6}
                  lineHeight={4.9}
                  maxLen={5}
                />
                <VerticalCharColumn
                  text="スバラシク"
                  color={masemaTextColor}
                  fontSize={4.6}
                  lineHeight={4.9}
                  maxLen={5}
                />
              </View>
            ) : (
              <VerticalCharColumn
                text={spec.topLabel || '演習'}
                color={masemaTextColor}
                fontSize={8.2}
                lineHeight={8.8}
                maxLen={2}
              />
            )}
          </View>

          <View style={styles.spineMiddleArea}>
            <VerticalCharColumn
              text={spec.shortTitle}
              color={masemaTextColor}
              fontSize={titleSize}
              lineHeight={titleSize + 0.4}
              maxLen={6}
            />
            {spec.hasRevisionBox ? (
              <View style={[styles.masemaRevBox, { backgroundColor: spec.topColor, borderColor: masemaTextColor }]}>
                <Text style={[styles.masemaRevMain, { color: masemaTextColor }]}>改訂</Text>
                <Text style={[styles.masemaRevSub, { color: masemaTextColor }]}>revision</Text>
              </View>
            ) : null}
            <VerticalCharColumn
              text={spec.masemaSubSeries || 'キャンパス・ゼミ'}
              color={masemaTextColor}
              fontSize={5.0}
              lineHeight={5.3}
              maxLen={8}
            />
          </View>

          <View style={styles.masemaSpineFooter}>
            {spec.coAuthorLabel ? (
              <View style={styles.twoColVertical}>
                <VerticalCharColumn
                  text={spec.authorLabel || '馬場敬之'}
                  color="#1E293B"
                  fontSize={5.0}
                  lineHeight={5.3}
                  maxLen={4}
                />
                <VerticalCharColumn
                  text={spec.coAuthorLabel}
                  color="#1E293B"
                  fontSize={5.0}
                  lineHeight={5.3}
                  maxLen={3}
                />
              </View>
            ) : (
              <VerticalCharColumn
                text={spec.authorLabel || '馬場敬之'}
                color="#1E293B"
                fontSize={5.2}
                lineHeight={5.5}
                maxLen={4}
              />
            )}
            <View style={styles.masemaBlueWave}>
              <Text style={styles.masemaBlueM}>M</Text>
            </View>
            <Text style={styles.masemaTinyLogo}>マセマ</Text>
          </View>
        </View>
      );
    }

    // 10. 金のフレーズ・その他標準背表紙
    return (
      <View style={[styles.fullSpineFill, { backgroundColor: spec.bodyColor }]}>
        <View style={[styles.spineTopBand, { backgroundColor: spec.topColor }]}>
          <Text
            style={[styles.spineTopLabel, { color: spec.topTextColor || '#FFFFFF' }]}
            numberOfLines={1}
          >
            {spec.topLabel || '編入'}
          </Text>
        </View>
        <View style={styles.spineMiddleArea}>
          <VerticalCharColumn
            text={spec.shortTitle}
            color={spec.textColor}
            fontSize={spec.width <= 32 ? 8.0 : 8.8}
            lineHeight={spec.width <= 32 ? 8.5 : 9.3}
            maxLen={10}
          />
        </View>
        <View style={[styles.spineBottomBand, { backgroundColor: spec.bottomColor }]}>
          <View
            style={[
              styles.spineLogoBox,
              { borderColor: spec.bottomTextColor || 'rgba(255,255,255,0.75)' },
            ]}
          >
            <Text
              style={[
                styles.spineLogoChar,
                { color: spec.bottomTextColor || '#FFFFFF' },
              ]}
            >
              {spec.publisherMark}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <Pressable onPress={() => onPress(book)} style={leanRight ? { marginLeft: 5 } : undefined}>
      <Animated.View
        style={[
          styles.spineContainer,
          {
            width: spec.width,
            height: spec.height,
            transform: [
              { translateY },
              ...(leanRight ? [{ rotate: '-4deg' }] : []),
            ],
          },
          isSelected && styles.spineSelected,
        ]}
      >
        {/* 本の天（白い紙束） */}
        <View style={styles.bookTopPages} />
        {renderInnerSpine()}
        {/* 製本溝の立体ハイライト＆シャドウ */}
        <View style={styles.spineGrooveLeft} />
        <View style={styles.spineGrooveRight} />
      </Animated.View>
    </Pressable>
  );
};

export const LibraryCatalogSection: React.FC<{
  targets: TargetUniEntry[];
  books: BookItem[];
}> = ({ targets, books }) => {
  const isDarkTheme = useAutoTimeTheme();
  const safeTargets = targets;
  const targetUnis = useMemo(
    () => Array.from(new Set(safeTargets.map((t) => t.university).filter(Boolean))),
    [safeTargets]
  );

  const dedupedBooks = useMemo(() => {
    const map = new Map<string, BookItem>();
    for (const b of Array.isArray(books) ? books : []) {
      if (!b || !b.title) continue;
      const spec = getSpineSpec(b);
      const normKey = `${spec.template}_${spec.shortTitle}`.replace(/s+/g, '');
      const existing = map.get(normKey);
      if (!existing || (b.description || '').length > (existing.description || '').length) {
        map.set(normKey, b);
      }
    }
    return Array.from(map.values());
  }, [books]);

  const subjects = useMemo(() => {
    const set = new Set<string>();
    dedupedBooks.forEach((b) => {
      const s = b.subject || b.category;
      if (s && s !== 'すべて') set.add(s);
    });
    const list = Array.from(set);
    return list.length > 0 ? list : ['数学'];
  }, [dedupedBooks]);

  const [viewMode, setViewMode] = useState<'shelf' | 'ranking'>('shelf');
  const [selectedSubjectIdx, setSelectedSubjectIdx] = useState<number>(0);
  const safeIdx = Math.min(selectedSubjectIdx, Math.max(0, subjects.length - 1));
  const selectedSubject = subjects[safeIdx] || '数学';

  const [selectedUni, setSelectedUni] = useState<string>('ALL');
  const [openedBook, setOpenedBook] = useState<BookItem | null>(null);
  const [spreadAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(0));
  const tabScrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);

  const activeUni =
    selectedUni !== 'ALL' && targetUnis.includes(selectedUni) ? selectedUni : 'ALL';

  const bookHitMap = useMemo(() => {
    const filteredArticles =
      activeUni !== 'ALL'
        ? ALL_PASSED_ARTICLES.filter((a) => a.university === activeUni)
        : targetUnis.length > 0
        ? ALL_PASSED_ARTICLES.filter((a) => a.university && targetUnis.includes(a.university))
        : ALL_PASSED_ARTICLES;

    const pool = filteredArticles.length > 0 ? filteredArticles : ALL_PASSED_ARTICLES;
    const texts = pool.map((a) => {
      const extra = [
        ...(Array.isArray(a.books) ? a.books : []),
        ...(Array.isArray(a.usedBooks) ? a.usedBooks : []),
        ...(Array.isArray(a.tags) ? a.tags : []),
      ].join(' ');
      return `${a.title || ''} ${extra} ${a.summary || ''} ${a.content || ''}`;
    });

    const hitMap = new Map<string, number>();
    dedupedBooks.forEach((book) => {
      const matchers = buildMatchers(book);
      let hits = 0;
      if (matchers.length > 0) {
        for (const t of texts) {
          if (matchers.some((rx) => rx.test(t))) hits += 1;
        }
      }
      hitMap.set(book.title, hits);
    });
    return hitMap;
  }, [activeUni, targetUnis, dedupedBooks]);

  const currentShelf = useMemo(() => {
    const list = dedupedBooks.filter(
      (b) => (b.subject || b.category) === selectedSubject
    );
    const sorted = [...list].sort(
      (a, b) => (bookHitMap.get(b.title) || 0) - (bookHitMap.get(a.title) || 0)
    );

    const rows: BookItem[][] = [];
    let currentRow: BookItem[] = [];
    let currentWidth = 0;
    const maxRowWidth = 266;

    for (const book of sorted) {
      const w = getSpineSpec(book).width + 3;
      if (currentRow.length > 0 && currentWidth + w > maxRowWidth) {
        rows.push(currentRow);
        currentRow = [book];
        currentWidth = w;
      } else {
        currentRow.push(book);
        currentWidth += w;
      }
    }
    if (currentRow.length > 0) {
      rows.push(currentRow);
    }

    return {
      subject: selectedSubject,
      books: sorted,
      rows,
    };
  }, [selectedSubject, dedupedBooks, bookHitMap]);

  const { topRanked, rankingScopeText } = useMemo(() => {
    const top10 = currentShelf.books
      .filter((b) => (bookHitMap.get(b.title) || 0) > 0)
      .slice(0, 10);

    const scopeText =
      activeUni !== 'ALL'
        ? `${activeUni} 合格者の人気順`
        : targetUnis.length > 0
        ? `志望校（${targetUnis.join('・')}）合格者の人気順`
        : '全合格体験記の人気順';

    return { topRanked: top10, rankingScopeText: scopeText };
  }, [currentShelf, bookHitMap, activeUni, targetUnis]);

  const switchSubjectWithSlide = useCallback((nextIdx: number, direction: 1 | -1) => {
    if (nextIdx < 0 || nextIdx >= subjects.length) return;
    setSelectedSubjectIdx(nextIdx);
    tabScrollRef.current?.scrollTo({
      x: Math.max(0, nextIdx * 84 - 60),
      animated: true,
    });
    slideAnim.setValue(direction * 44);
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      friction: 8,
      tension: 110,
    }).start();
  }, [subjects.length, slideAnim]);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const handleTouchStart = useCallback((event: GestureResponderEvent) => {
    touchStartRef.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
    };
    return false;
  }, []);
  const handleMoveShouldSetResponder = useCallback((event: GestureResponderEvent) => {
    const start = touchStartRef.current;
    if (!start) return false;
    const dx = event.nativeEvent.pageX - start.x;
    const dy = event.nativeEvent.pageY - start.y;
    return Math.abs(dx) > 22 && Math.abs(dx) > Math.abs(dy) * 1.4;
  }, []);
  const handleResponderRelease = useCallback((event: GestureResponderEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const dx = event.nativeEvent.pageX - start.x;
    if (dx < -35 && safeIdx < subjects.length - 1) {
      switchSubjectWithSlide(safeIdx + 1, 1);
    } else if (dx > 35 && safeIdx > 0) {
      switchSubjectWithSlide(safeIdx - 1, -1);
    }
  }, [safeIdx, subjects.length, switchSubjectWithSlide]);
  const handleResponderTerminate = useCallback(() => {
    touchStartRef.current = null;
  }, []);

  const handleOpenBook = (book: BookItem) => {
    setOpenedBook(book);
    spreadAnim.setValue(0);
    Animated.spring(spreadAnim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 7,
      tension: 95,
    }).start();
  };

  const handleCloseBook = () => {
    Animated.timing(spreadAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      setOpenedBook(null);
    });
  };

  const openAmazonPage = (book: BookItem) => {
    const rawUrl = book.url || book.amazonUrl;
    const url =
      toHttpsUrl(rawUrl) ||
      `https://www.amazon.co.jp/s?k=${encodeURIComponent(book.title)}`;
    Linking.openURL(url).catch(() => {});
  };

  const openedSpec = useMemo(
    () => (openedBook ? getSpineSpec(openedBook) : null),
    [openedBook]
  );

  const modalScale = spreadAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1],
  });

  return (
    <View style={styles.wrapper}>
      <View style={styles.modeSwitchContainer}>
        <Pressable
          style={[
            styles.modeSwitchBtn,
            viewMode === 'shelf' && styles.modeSwitchBtnActive,
          ]}
          onPress={() => setViewMode('shelf')}
        >
          <Text
            style={[
              styles.modeSwitchText,
              viewMode === 'shelf' && styles.modeSwitchTextActive,
            ]}
          >
            📚 科目別本棚
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.modeSwitchBtn,
            viewMode === 'ranking' && styles.modeSwitchBtnActive,
          ]}
          onPress={() => setViewMode('ranking')}
        >
          <Text
            style={[
              styles.modeSwitchText,
              viewMode === 'ranking' && styles.modeSwitchTextActive,
            ]}
          >
            🏆 合格者ランキング
          </Text>
        </Pressable>
      </View>

      <ScrollView
        ref={tabScrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.subjectBar}
      >
        {subjects.map((subj, idx) => {
          const active = safeIdx === idx;
          return (
            <Pressable
              key={subj}
              style={[styles.subjectPill, active && styles.subjectPillActive]}
              onPress={() =>
                switchSubjectWithSlide(idx, idx >= safeIdx ? 1 : -1)
              }
            >
              <Text style={[styles.subjectPillText, active && styles.subjectPillTextActive]}>
                {subj}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {viewMode === 'shelf' ? (
        <View>
          <View style={styles.swipeGuideRow}>
            <Text style={styles.swipeGuideLabel}>
              {currentShelf.subject}の本棚
            </Text>
            <Text style={styles.swipeGuideHint}>← 横にスライドで科目切替 →</Text>
          </View>

          <View
            onMoveShouldSetResponder={handleMoveShouldSetResponder}
            onResponderRelease={handleResponderRelease}
            onResponderTerminate={handleResponderTerminate}
            onStartShouldSetResponder={handleTouchStart}
          >
            <Animated.View
              style={[
                styles.cabinetOuter,
                { transform: [{ translateX: slideAnim }] },
              ]}
            >
              <View style={styles.cabinetHeader}>
                <View style={styles.brassNameplate}>
                  <Text style={styles.brassNameplateText}>
                    {currentShelf.subject}の本棚 ・ 全{currentShelf.books.length}冊
                  </Text>
                </View>
                <Text style={styles.cabinetSubHint}>タップして開く</Text>
              </View>

              {currentShelf.rows.map((rowBooks, rIdx) => (
                <View key={`shelf_${currentShelf.subject}_${rIdx}`} style={styles.shelfUnit}>
                  <View style={styles.shelfInterior}>
                    <View style={styles.shelfTopShadow} />
                    <View style={styles.shelfSideShadowLeft} />
                    <View style={styles.shelfSideShadowRight} />

                    <View style={styles.booksLine}>
                      {rowBooks.map((book, bIdx) => (
                        <RealisticSpineBook
                          key={`spine_${currentShelf.subject}_${book.title}_${bIdx}`}
                          book={book}
                          isSelected={openedBook?.title === book.title}
                          leanRight={bIdx === rowBooks.length - 1 && rowBooks.length <= 4}
                          isDarkTheme={isDarkTheme}
                          onPress={handleOpenBook}
                        />
                      ))}

                    </View>
                  </View>

                  <View style={styles.plankSurface} />
                  <View style={styles.plankFrontEdge}>
                    <View style={styles.plankGrain} />
                  </View>
                  <View style={styles.plankDropShadow} />
                </View>
              ))}

              <View style={styles.cabinetFooter}>
                <Pressable
                  onPress={() =>
                    safeIdx > 0 && switchSubjectWithSlide(safeIdx - 1, -1)
                  }
                  disabled={safeIdx === 0}
                  hitSlop={8}
                >
                  <Text
                    style={[
                      styles.navShelfLink,
                      safeIdx === 0 && { opacity: 0.35 },
                    ]}
                  >
                    ‹ 前の科目
                  </Text>
                </Pressable>

                <View style={styles.dotsRow}>
                  {subjects.map((s, dotIdx) => (
                    <Pressable
                      key={`dot_${s}`}
                      onPress={() =>
                        switchSubjectWithSlide(dotIdx, dotIdx >= safeIdx ? 1 : -1)
                      }
                      hitSlop={6}
                    >
                      <View
                        style={[
                          styles.pageDot,
                          dotIdx === safeIdx && styles.pageDotActive,
                        ]}
                      />
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  onPress={() =>
                    safeIdx < subjects.length - 1
                      ? switchSubjectWithSlide(safeIdx + 1, 1)
                      : switchSubjectWithSlide(0, -1)
                  }
                  hitSlop={8}
                >
                  <Text style={styles.navShelfLink}>
                    {safeIdx < subjects.length - 1
                      ? `${subjects[safeIdx + 1]} ›`
                      : '最初へ ↺'}
                  </Text>
                </Pressable>
              </View>
            </Animated.View>
          </View>
        </View>
      ) : (
        <View style={styles.rankCard}>
          <View style={styles.rankHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rankTitle}>
                志望校合格者の人気参考書（{selectedSubject}）
              </Text>
              <Text style={styles.rankSubtitle}>{rankingScopeText}</Text>
            </View>
            <View style={styles.topBadge}>
              <Text style={styles.topBadgeText}>POPULAR</Text>
            </View>
          </View>

          {targetUnis.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.uniRow}
            >
              <Pressable
                style={[styles.uniChip, activeUni === 'ALL' && styles.uniChipActive]}
                onPress={() => setSelectedUni('ALL')}
              >
                <Text style={[styles.uniChipText, activeUni === 'ALL' && styles.uniChipTextActive]}>
                  志望校すべて
                </Text>
              </Pressable>
              {targetUnis.map((uni) => (
                <Pressable
                  key={uni}
                  style={[styles.uniChip, activeUni === uni && styles.uniChipActive]}
                  onPress={() => setSelectedUni(uni)}
                >
                  <Text style={[styles.uniChipText, activeUni === uni && styles.uniChipTextActive]}>
                    {uni}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          {topRanked.length === 0 ? (
            <Text style={styles.emptyRankText}>
              この条件に一致する体験記データがありません
            </Text>
          ) : (
            <View style={styles.rankList}>
              {topRanked.map((book, index) => (
                <Pressable
                  key={`rank_${book.title}_${index}`}
                  style={({ pressed }) => [styles.rankRow, pressed && { opacity: 0.78 }]}
                  onPress={() => handleOpenBook(book)}
                >
                  <View
                    style={[
                      styles.numBox,
                      index === 0 && styles.num1,
                      index === 1 && styles.num2,
                      index === 2 && styles.num3,
                    ]}
                  >
                    <Text style={[styles.numText, index <= 2 && { color: '#FFFFFF' }]}>
                      {index + 1}
                    </Text>
                  </View>

                  <View style={styles.rankInfo}>
                    <Text style={styles.rankBookTitle} numberOfLines={1}>
                      {book.title}
                    </Text>
                    <View style={styles.tagRow}>
                      <Text style={styles.tagSubject}>
                        {book.subject || book.category || '参考書'}
                      </Text>
                      {book.level ? <Text style={styles.tagLevel}>{book.level}</Text> : null}
                    </View>
                  </View>

                  <Text style={styles.openPrompt}>開く ›</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      <Modal
        visible={Boolean(openedBook)}
        transparent
        animationType="fade"
        onRequestClose={handleCloseBook}
      >
        <Pressable style={styles.modalOverlay} onPress={handleCloseBook}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            {openedBook && openedSpec && (
              <Animated.View
                style={[
                  styles.spreadWrapper,
                  {
                    opacity: spreadAnim,
                    transform: [{ scale: modalScale }],
                  },
                ]}
              >
                <View
                  style={[
                    styles.hardcoverBoard,
                    { backgroundColor: openedSpec.topColor },
                  ]}
                >
                  <View style={styles.openPagesBox}>
                    <View style={styles.leftPagePaper}>
                      <RealBookCoverPreview book={openedBook} spec={openedSpec} />

                      <View style={styles.leftBadgeGroup}>
                        <Text style={styles.leftSubjPill}>
                          {openedBook.subject || openedBook.category || '参考書'}
                        </Text>
                        {openedBook.level ? (
                          <Text style={styles.leftLevelLabel}>{openedBook.level}</Text>
                        ) : null}
                      </View>
                    </View>

                    <View style={styles.gutterCrease} />

                    <View style={styles.rightPagePaper}>
                      <View style={styles.rightTopBar}>
                        <Text style={styles.chapterTag}>BOOK REVIEW</Text>
                        <Pressable
                          style={styles.closeModalBtn}
                          onPress={handleCloseBook}
                          hitSlop={10}
                        >
                          <Text style={styles.closeModalText}>閉じる ✕</Text>
                        </Pressable>
                      </View>

                      <Text style={styles.bookFullTitle}>{openedBook.title}</Text>

                      <View style={styles.pageRule} />

                      <ScrollView
                        style={styles.reviewScroll}
                        showsVerticalScrollIndicator={false}
                      >
                        <Text style={styles.reviewText}>
                          {openedBook.description ||
                            openedBook.comment ||
                            '高専からの3年次編入試験で多くの合格者が愛用している定番の参考書です。基礎の定着から過去問演習へのステップアップに最適です。'}
                        </Text>
                      </ScrollView>

                      <Pressable
                        style={({ pressed }) => [
                          styles.amazonPurchaseBtn,
                          pressed && { opacity: 0.85 },
                        ]}
                        onPress={() => openAmazonPage(openedBook)}
                      >
                        <Text style={styles.amazonPurchaseText}>
                          Amazonで購入ページを見る ↗
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.bottomPaperEdges} />
                </View>
              </Animated.View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = createAutoDarkStyleSheet(StyleSheet.create({
  wrapper: {
    paddingBottom: 28,
  },
  modeSwitchContainer: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 3,
    marginBottom: 10,
  },
  modeSwitchBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSwitchBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  modeSwitchText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  modeSwitchTextActive: {
    color: '#0F766E',
    fontWeight: '800',
  },
  subjectBar: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 12,
  },
  subjectPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  subjectPillActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  subjectPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  subjectPillTextActive: {
    color: '#FFFFFF',
  },
  rankCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  rankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  rankTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  rankSubtitle: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  topBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  topBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#047857',
  },
  uniRow: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 10,
  },
  uniChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  uniChipActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  uniChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  uniChipTextActive: {
    color: '#FFFFFF',
  },
  emptyRankText: {
    fontSize: 12,
    color: '#475569',
    paddingVertical: 6,
  },
  rankList: {
    gap: 7,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  numBox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  num1: { backgroundColor: '#D97706' },
  num2: { backgroundColor: '#64748B' },
  num3: { backgroundColor: '#B45309' },
  numText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E293B',
  },
  rankInfo: {
    flex: 1,
  },
  rankBookTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  tagSubject: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0F766E',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  tagLevel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#475569',
  },
  openPrompt: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
  },
  swipeGuideRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  swipeGuideLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  swipeGuideHint: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
  },
  cabinetOuter: {
    backgroundColor: '#5C3A21',
    borderRadius: 18,
    padding: 8,
    borderWidth: 2,
    borderColor: '#3E2412',
  },
  cabinetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#724829',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopLeftRadius: 11,
    borderTopRightRadius: 11,
    borderBottomWidth: 2,
    borderBottomColor: '#3E2412',
  },
  brassNameplate: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#D97706',
  },
  brassNameplateText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#78350F',
  },
  cabinetSubHint: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FDE68A',
  },
  shelfUnit: {
    backgroundColor: '#3E2412',
  },
  shelfInterior: {
    backgroundColor: '#2B180C',
    paddingTop: 22,
    paddingHorizontal: 8,
    minHeight: 224,
    justifyContent: 'flex-end',
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderColor: '#6B4226',
    overflow: 'hidden',
  },
  shelfTopShadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 15,
    backgroundColor: 'rgba(0,0,0,0.44)',
  },
  shelfSideShadowLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 8,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  shelfSideShadowRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 8,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  booksLine: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2.5,
  },
  plankSurface: {
    height: 4,
    backgroundColor: '#D99B66',
  },
  plankFrontEdge: {
    height: 13,
    backgroundColor: '#9C663D',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  plankGrain: {
    height: 1.5,
    backgroundColor: '#7C4D2B',
    borderRadius: 1,
    opacity: 0.6,
  },
  plankDropShadow: {
    height: 5,
    backgroundColor: '#1F1006',
  },
  cabinetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#4A2C16',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pageDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(254, 243, 199, 0.35)',
  },
  pageDotActive: {
    width: 18,
    backgroundColor: '#FDE047',
  },
  navShelfLink: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#FDE68A',
  },

  /* === 実物再現背表紙共通 === */
  spineContainer: {
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    overflow: 'hidden',
    borderWidth: 0.8,
    borderColor: 'rgba(0,0,0,0.45)',
    backgroundColor: '#FFFFFF',
  },
  spineSelected: {
    borderColor: '#FDE047',
    borderWidth: 1.8,
  },
  bookTopPages: {
    height: 3.5,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 0.5,
    borderBottomColor: '#CBD5E1',
  },
  fullSpineFill: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spineGrooveLeft: {
    position: 'absolute',
    left: 2.2,
    top: 3.5,
    bottom: 0,
    width: 1.2,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  spineGrooveRight: {
    position: 'absolute',
    right: 2.2,
    top: 3.5,
    bottom: 0,
    width: 1.2,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  spineMiddleArea: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    overflow: 'hidden',
  },
  twoColVertical: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1.5,
  },
  whiteOutlinedChar: {
    textShadowColor: '#FFFFFF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 2.5,
  },

  /* 大日本図書 */
  dainipponFooter: {
    paddingBottom: 6,
    alignItems: 'center',
    gap: 3,
  },
  dainipponSquare: {
    width: 9,
    height: 9,
    borderWidth: 1,
    borderColor: '#374151',
  },

  /* 金子書房（徹底研究・過去問特訓） */
  kanekoTopBlue: {
    width: '100%',
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kanekoBottomBand: {
    width: '100%',
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1.5,
  },
  kanekoKBox: {
    width: 16,
    height: 16,
    borderWidth: 1.1,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kanekoKChar: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#1E293B',
  },
  kanekoPubTiny: {
    fontSize: 5.2,
    fontWeight: '800',
    color: '#1E293B',
  },

  /* 細野シリーズ */
  spineBearHead: {
    marginTop: 4,
    width: 22,
    height: 15,
    borderRadius: 9,
    backgroundColor: '#FDE047',
    borderWidth: 0.8,
    borderColor: '#78350F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spineBearEarL: {
    position: 'absolute',
    top: -3,
    left: 1,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FDE047',
    borderWidth: 0.8,
    borderColor: '#78350F',
  },
  spineBearEarR: {
    position: 'absolute',
    top: -3,
    right: 1,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FDE047',
    borderWidth: 0.8,
    borderColor: '#78350F',
  },
  spineBearFaceText: {
    fontSize: 5.5,
    fontWeight: '900',
    color: '#78350F',
  },
  hosonoFooter: {
    width: '100%',
    paddingVertical: 4,
    alignItems: 'center',
  },
  hosonoFooterText: {
    fontSize: 6.2,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  /* 森北出版 */
  whiteInverseBox: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 3,
    paddingVertical: 2,
    borderRadius: 1.5,
    marginVertical: 2,
  },
  greenOutlineTag: {
    borderWidth: 1,
    borderColor: '#FFFFFF',
    paddingHorizontal: 3,
    paddingVertical: 2,
    marginVertical: 2,
  },
  morikitaBottom: {
    width: '100%',
    paddingBottom: 4,
    alignItems: 'center',
    gap: 2,
  },
  morikitaWhiteFooter: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    paddingVertical: 4,
    alignItems: 'center',
    gap: 1.5,
  },
  morikitaCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  morikitaCircleChar: {
    fontSize: 7.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  morikitaCodeText: {
    fontSize: 5.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* サイエンス社 */
  scienceGreyTop: {
    width: '100%',
    height: 54,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: '#64748B',
  },
  scienceYellowBottom: {
    flex: 1,
    width: '100%',
    backgroundColor: '#EAB308',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  ochreFooter: {
    paddingBottom: 5,
    alignItems: 'center',
  },
  sciencePubTiny: {
    fontSize: 5.4,
    fontWeight: '800',
    color: '#1E293B',
  },

  /* 弱点克服シリーズ */
  jakutenSpineTop: {
    paddingTop: 5,
    alignItems: 'center',
  },
  jakutenSquareBox: {
    borderWidth: 1.2,
    paddingHorizontal: 3,
    paddingVertical: 2,
  },
  jakutenBluePill: {
    marginTop: 3,
    paddingHorizontal: 4,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  jakutenBluePillText: {
    fontSize: 5.6,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  jakutenRedBand: {
    width: '100%',
    paddingVertical: 4,
    alignItems: 'center',
    gap: 2,
  },
  tokyoToshoIcon: {
    width: 14,
    height: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokyoToshoChar: {
    fontSize: 8,
    fontWeight: '900',
  },
  tokyoToshoText: {
    fontSize: 5.2,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* マセマ */
  masemaSpineTop: {
    width: '100%',
    minHeight: 28,
    paddingVertical: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  masemaRevBox: {
    marginVertical: 2,
    borderWidth: 1,
    borderColor: '#0F172A',
    paddingHorizontal: 3,
    paddingVertical: 1,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  masemaRevMain: {
    fontSize: 6.2,
    fontWeight: '900',
    color: '#1E293B',
    lineHeight: 7,
  },
  masemaRevSub: {
    fontSize: 4.5,
    fontWeight: '800',
    color: '#DC2626',
    lineHeight: 5,
  },
  masemaSpineFooter: {
    width: '100%',
    backgroundColor: '#FEF9C3',
    paddingVertical: 2.5,
    alignItems: 'center',
    gap: 1,
    borderTopWidth: 0.5,
    borderTopColor: '#E2E8F0',
  },
  masemaBlueWave: {
    width: 15,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  masemaBlueM: {
    fontSize: 7,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  masemaTinyLogo: {
    fontSize: 5.2,
    fontWeight: '900',
    color: '#0369A1',
  },

  /* 標準背表紙 */
  spineTopBand: {
    width: '100%',
    paddingVertical: 3,
    alignItems: 'center',
  },
  spineTopLabel: {
    fontSize: 6,
    fontWeight: '900',
  },
  spineBottomBand: {
    width: '100%',
    paddingVertical: 4,
    alignItems: 'center',
  },
  spineLogoBox: {
    width: 14,
    height: 14,
    borderRadius: 2.5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spineLogoChar: {
    fontSize: 7.5,
    fontWeight: '900',
  },

  /* === 見開きモーダル & 表紙アート === */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  spreadWrapper: {
    width: 348,
    maxWidth: '100%',
  },
  hardcoverBoard: {
    borderRadius: 14,
    padding: 6,
  },
  openPagesBox: {
    flexDirection: 'row',
    backgroundColor: '#FFFDF9',
    borderRadius: 9,
    minHeight: 300,
    overflow: 'hidden',
  },
  leftPagePaper: {
    width: '38%',
    backgroundColor: '#FAF6EE',
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverStage: {
    width: 104,
    height: 148,
    position: 'relative',
  },
  realCoverOverlayImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 104,
    height: 148,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
  },
  artBookWrap: {
    width: 104,
    height: 148,
    borderRadius: 6,
    borderWidth: 1.2,
    overflow: 'hidden',
    justifyContent: 'space-between',
    shadowColor: '#0F172A',
    shadowOffset: { width: 2, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 5,
    elevation: 4,
  },
  artBookSpineEdge: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 5,
    backgroundColor: 'rgba(0,0,0,0.14)',
    zIndex: 5,
  },
  kinseiHeaderBar: {
    backgroundColor: '#1E3A8A',
    paddingVertical: 4,
    alignItems: 'center',
  },
  kinseiHeaderSmall: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  kinseiMathGrid: {
    paddingHorizontal: 8,
    paddingTop: 4,
    opacity: 0.28,
  },
  kinseiFormulaWatermark: {
    fontSize: 7,
    fontWeight: '700',
    color: '#1E40AF',
  },
  kinseiTitleBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  kinseiMainTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#1E293B',
    textAlign: 'center',
    lineHeight: 17,
  },
  kinseiAccentRibbon: {
    marginTop: 5,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 3,
  },
  kinseiAccentText: {
    fontSize: 6.2,
    fontWeight: '800',
  },
  kinseiFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  kinseiAuthor: {
    fontSize: 7,
    fontWeight: '800',
    color: '#1E293B',
  },
  kinseiPubBadge: {
    borderWidth: 1,
    borderColor: '#1E3A8A',
    paddingHorizontal: 3,
    borderRadius: 2,
  },
  kinseiPubText: {
    fontSize: 6,
    fontWeight: '900',
    color: '#1E3A8A',
  },
  masemaTopBanner: {
    paddingVertical: 4,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  masemaCatch: {
    fontSize: 6.2,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  masemaYellowLine: {
    height: 3.5,
    backgroundColor: '#FACC15',
  },
  masemaBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  masemaMainTitle: {
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
  masemaSubPill: {
    marginTop: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#DC2626',
  },
  masemaSubPillText: {
    fontSize: 6.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  masemaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 4,
    backgroundColor: '#FEF9C3',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  masemaAuthor: {
    fontSize: 6.8,
    fontWeight: '800',
    color: '#1E293B',
  },
  masemaLogo: {
    fontSize: 7.5,
    fontWeight: '900',
    color: '#0369A1',
  },
  jakutenTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingTop: 6,
  },
  jakutenSeries: {
    fontSize: 6.5,
    fontWeight: '900',
  },
  jakutenCircleBadge: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 999,
  },
  jakutenCircleText: {
    fontSize: 5.8,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  jakutenCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  jakutenTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#1E293B',
    textAlign: 'center',
    lineHeight: 16,
  },
  jakutenDivider: {
    width: 44,
    height: 2,
    marginVertical: 5,
    borderRadius: 1,
  },
  jakutenSub: {
    fontSize: 6.2,
    fontWeight: '700',
    color: '#475569',
  },
  jakutenBottomBand: {
    paddingVertical: 5,
    alignItems: 'center',
  },
  jakutenAuthor: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hosonoTop: {
    alignItems: 'center',
    paddingTop: 8,
    gap: 3,
  },
  bearFace: {
    width: 26,
    height: 18,
    borderRadius: 10,
    backgroundColor: '#FDE047',
    borderWidth: 1,
    borderColor: '#78350F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bearEarLeft: {
    position: 'absolute',
    top: -3,
    left: 2,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FDE047',
    borderWidth: 1,
    borderColor: '#78350F',
  },
  bearEarRight: {
    position: 'absolute',
    top: -3,
    right: 2,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FDE047',
    borderWidth: 1,
    borderColor: '#78350F',
  },
  bearEyes: {
    fontSize: 6.5,
    fontWeight: '900',
    color: '#78350F',
  },
  hosonoSeries: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  hosonoCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  hosonoMain: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  hosonoSub: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FEF3C7',
    marginTop: 3,
  },
  hosonoBottom: {
    paddingVertical: 4,
    alignItems: 'center',
  },
  hosonoPub: {
    fontSize: 7.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  kinfreTop: {
    paddingTop: 7,
    alignItems: 'center',
    gap: 3,
  },
  kinfreToeic: {
    fontSize: 6.5,
    fontWeight: '800',
    color: '#A1A1AA',
  },
  kinfreTag: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 3,
  },
  kinfreTagText: {
    fontSize: 6.5,
    fontWeight: '900',
    color: '#18181B',
  },
  kinfreCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kinfreBigKanji: {
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 38,
  },
  kinfreSubTitle: {
    fontSize: 10.5,
    fontWeight: '900',
  },
  kinfreBottom: {
    borderTopWidth: 1,
    paddingVertical: 5,
    alignItems: 'center',
  },
  kinfreAuthor: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#E4E4E7',
  },
  miniCoverBandTop: {
    paddingVertical: 4,
    alignItems: 'center',
  },
  miniCoverBandTopText: {
    fontSize: 7.5,
    fontWeight: '800',
  },
  miniCoverCenter: {
    flex: 1,
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniCoverTitle: {
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 15,
  },
  miniCoverBandBottom: {
    paddingVertical: 4,
    alignItems: 'center',
  },
  miniCoverBandBottomText: {
    fontSize: 8.5,
    fontWeight: '800',
  },
  leftBadgeGroup: {
    marginTop: 10,
    alignItems: 'center',
    gap: 4,
  },
  leftSubjPill: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0F766E',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  leftLevelLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
  },
  gutterCrease: {
    width: 10,
    backgroundColor: '#EDE6D6',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#DDD3BE',
  },
  rightPagePaper: {
    flex: 1,
    backgroundColor: '#FFFDF9',
    padding: 13,
    justifyContent: 'space-between',
  },
  rightTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  chapterTag: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#94A3B8',
  },
  closeModalBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  closeModalText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#475569',
  },
  bookFullTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    lineHeight: 20,
  },
  pageRule: {
    height: 1,
    backgroundColor: '#F8FAFC',
    marginVertical: 8,
  },
  reviewScroll: {
    maxHeight: 135,
    marginBottom: 10,
  },
  reviewText: {
    fontSize: 12,
    color: '#1E293B',
    lineHeight: 18,
  },
  amazonPurchaseBtn: {
    backgroundColor: '#FF9900',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  amazonPurchaseText: {
    color: '#1E293B',
    fontSize: 12,
    fontWeight: '800',
  },
  bottomPaperEdges: {
    height: 4,
    marginHorizontal: 4,
    backgroundColor: '#E2D9C5',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
}));

export default LibraryCatalogSection;
