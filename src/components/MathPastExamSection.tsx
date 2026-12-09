import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  AppState,
  AppStateStatus,
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  ScrollView,
  Platform,
  Alert,
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Rect, Line, Circle, Path, Defs, LinearGradient, Stop, G, Ellipse, Mask } from 'react-native-svg';
import STAGES_DATA from './mathStages.json';
import { EXTRA_MATH_STAGES } from '../data/extraMathStages';
import { ULTIMATE_MATH_STAGES } from '../data/ultimateMathStages';
import { createAutoDarkStyleSheet } from '../hooks/createAutoDarkStyleSheet';
import { useAutoTimeTheme } from '../hooks/useAutoTimeTheme';


import { MATH_YOUTUBE_CHANNELS, MathYouTubeChannel } from '../data/mathVideos';

const WATCHED_VIDEOS_STORAGE_KEY = '@hennyu/math-watched-videos-v1';
const SAVED_GUIDELINE_PDFS_KEY = '@saved_guideline_pdfs';

export interface MathPastExamSectionProps {
  targetUniversities?: string[];
  initialView?: 'courses' | 'videos';
  savedGuidelineCount?: number;
}

interface StageQuestion {
  stage: number;
  chapter: number;
  title: string;
  field: string;
  difficulty: string;
  universityTag: string;
  question: string;
  choices: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  referenceUrl: string;
}

type CourseDifficulty = 'STANDARD' | 'ADVANCED' | 'MASTER' | 'EXTRA' | 'ULTIMATE';
type ReviewStorageStatus = 'loading' | 'ready' | 'error';

interface PersistedMathReviewData {
  version: 1;
  pinnedStageIds: string[];
  wrongStageIds: string[];
  attemptedStageIds: string[];
  clearedStages: number[];
}

const REVIEW_STORAGE_KEY = '@hennyu/math-review-stage-ids-v1';
const TARGET_UNIVERSITIES_KEY = '@target_universities';

const getReviewStageId = (stage: Pick<StageQuestion, 'stage' | 'difficulty'>): string =>
  `${stage.difficulty}:${stage.stage}`;

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item): item is string => typeof item === 'string');

const isNumberArray = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item): item is number => typeof item === 'number');

const isPersistedMathReviewData = (value: unknown): value is PersistedMathReviewData =>
  typeof value === 'object'
  && value !== null
  && 'version' in value
  && value.version === 1
  && 'pinnedStageIds' in value
  && isStringArray(value.pinnedStageIds)
  && 'wrongStageIds' in value
  && isStringArray(value.wrongStageIds)
  && 'attemptedStageIds' in value
  && isStringArray(value.attemptedStageIds)
  && 'clearedStages' in value
  && isNumberArray(value.clearedStages);

interface ChapterTheme {
  id: number;
  code: string;
  zoneName: string;
  subtitle: string;
  accent: string;
  accentDark: string;
  accentSoft: string;
  accentText: string;
}

const BASE_STAGES: StageQuestion[] = (STAGES_DATA as StageQuestion[]).filter((s) => s.stage <= 300);

const CHAPTER_THEMES: Record<number, ChapterTheme> = {
  1: { id: 1, code: 'AREA 01', zoneName: '深緑の針葉樹林 ― 微積分の試練', subtitle: '霧深い原生林の石段を駆け上がり、極限と微分の真理を掴め', accent: '#059669', accentDark: '#047857', accentSoft: '#ECFDF5', accentText: '#065F46' },
  2: { id: 2, code: 'AREA 02', zoneName: '蒼穹の渓谷 ― 不定積分の迷宮', subtitle: '幾重にも分かれる谷底のルートから原始関数を導き出せ', accent: '#0284C7', accentDark: '#0369A1', accentSoft: '#F0F9FF', accentText: '#075985' },
  3: { id: 3, code: 'AREA 03', zoneName: '白銀の氷河 ― 定積分の聖域', subtitle: '無限の果てまで続く広義積分とウォリスの氷壁を突破せよ', accent: '#0891B2', accentDark: '#0E7490', accentSoft: '#ECFEFF', accentText: '#155E75' },
  4: { id: 4, code: 'AREA 04', zoneName: '黄金の砂丘 ― 面積と体積の遺跡', subtitle: '回転体と弧長の幾何学が刻まれた古代神殿を踏破せよ', accent: '#D97706', accentDark: '#B45309', accentSoft: '#FFFBEB', accentText: '#92400E' },
  5: { id: 5, code: 'AREA 05', zoneName: '星屑の天文台 ― 無限級数の塔', subtitle: '収束と発散の境界を見極め、無限の和の法則を解き明かせ', accent: '#4F46E5', accentDark: '#4338CA', accentSoft: '#EEF2FF', accentText: '#3730A3' },
  6: { id: 6, code: 'AREA 06', zoneName: '雲海の連峰 ― 偏微分と極値', subtitle: '多変数空間の勾配を辿り、鞍点と極値の頂へ到達せよ', accent: '#7C3AED', accentDark: '#6D28D9', accentSoft: '#F5F3FF', accentText: '#5B21B6' },
  7: { id: 7, code: 'AREA 07', zoneName: '深海の海溝 ― 重積分と変数変換', subtitle: 'ヤコビアンの羅針盤を手に、極座標の深淵を制覇せよ', accent: '#2563EB', accentDark: '#1D4ED8', accentSoft: '#EFF6FF', accentText: '#1E40AF' },
  8: { id: 8, code: 'AREA 08', zoneName: '紅蓮の火山脈 ― 微分方程式', subtitle: 'ダイナミックに変化する自然法則の方程式を解き放て', accent: '#DC2626', accentDark: '#B91C1C', accentSoft: '#FEF2F2', accentText: '#991B1B' },
  9: { id: 9, code: 'AREA 09', zoneName: '鋼鉄の要塞 ― 行列演算の回廊', subtitle: '逆行列と階数の鍵を揃え、線形変換のゲートを開け', accent: '#0D9488', accentDark: '#0F766E', accentSoft: '#F0FDFA', accentText: '#115E59' },
  10: { id: 10, code: 'AREA 10', zoneName: '水晶の洞窟 ― 行列式の結晶', subtitle: '余因子展開の光を当て、多次元体積の秘密を暴け', accent: '#9333EA', accentDark: '#7E22CE', accentSoft: '#FAF5FF', accentText: '#6B21A8' },
  11: { id: 11, code: 'AREA 11', zoneName: '天空の浮島 ― ベクトル空間', subtitle: '核と像の次元定理を操り、抽象空間の架け橋を渡れ', accent: '#0284C7', accentDark: '#0369A1', accentSoft: '#F0F9FF', accentText: '#075985' },
  12: { id: 12, code: 'AREA 12', zoneName: '雷鳴の尖塔 ― 固有値と対角化', subtitle: '不変の方向を示す固有ベクトルを捉え、行列を対角化せよ', accent: '#EA580C', accentDark: '#C2410C', accentSoft: '#FFF7ED', accentText: '#9A3412' },
  13: { id: 13, code: 'AREA 13', zoneName: '翡翠の庭園 ― 内積と2次形式', subtitle: '直交基底の調和を築き、対称行列の主軸を見定めよ', accent: '#16A34A', accentDark: '#15803D', accentSoft: '#F0FDF4', accentText: '#166534' },
  15: { id: 15, code: 'EXTRA 01', zoneName: '幻想の鏡面湖 ― 複素解析', subtitle: '正則関数の軌道を辿り、留数定理の魔法で周回積分を解け', accent: '#4F46E5', accentDark: '#4338CA', accentSoft: '#EEF2FF', accentText: '#3730A3' },
  16: { id: 16, code: 'EXTRA 02', zoneName: '共鳴の大聖堂 ― フーリエ解析', subtitle: 'あらゆる波形を周波数へと分解し、パーセバルの調べを奏でよ', accent: '#0891B2', accentDark: '#0E7490', accentSoft: '#ECFEFF', accentText: '#155E75' },
  17: { id: 17, code: 'EXTRA 03', zoneName: '時空の制御室 ― ラプラス変換', subtitle: '時間領域から複素周波数領域へ転移し、初期値問題を瞬時に解け', accent: '#7C3AED', accentDark: '#6D28D9', accentSoft: '#F5F3FF', accentText: '#5B21B6' },
  18: { id: 18, code: 'EXTRA 04', zoneName: '終焉の王座 ― ベクトル解析', subtitle: '勾配・発散・回転とグリーンの定理を極め、編入数学の頂へ', accent: '#B45309', accentDark: '#92400E', accentSoft: '#FFFBEB', accentText: '#78350F' },
  19: { id: 19, code: 'ULTIMATE 01', zoneName: '広義積分と級数', subtitle: '積分評価と級数の収束を扱う', accent: '#0284C7', accentDark: '#0369A1', accentSoft: '#E0F2FE', accentText: '#075985' },
  20: { id: 20, code: 'ULTIMATE 02', zoneName: '多変数解析', subtitle: '偏微分・極値・変数変換を扱う', accent: '#0891B2', accentDark: '#0E7490', accentSoft: '#CFFAFE', accentText: '#155E75' },
  21: { id: 21, code: 'ULTIMATE 03', zoneName: '線形代数の応用', subtitle: '固有値・標準形・行列多項式を扱う', accent: '#2563EB', accentDark: '#1D4ED8', accentSoft: '#DBEAFE', accentText: '#1E40AF' },
  22: { id: 22, code: 'ULTIMATE 04', zoneName: '微分方程式', subtitle: '非同次方程式と級数解法を扱う', accent: '#0E7490', accentDark: '#155E75', accentSoft: '#CFFAFE', accentText: '#164E63' },
  23: { id: 23, code: 'ULTIMATE 05', zoneName: '複素解析', subtitle: '留数・ローラン展開・周回積分を扱う', accent: '#1D4ED8', accentDark: '#1E40AF', accentSoft: '#DBEAFE', accentText: '#1E3A8A' },
  24: { id: 24, code: 'ULTIMATE 06', zoneName: 'フーリエ・ラプラス変換', subtitle: '級数展開と積分変換を扱う', accent: '#0369A1', accentDark: '#075985', accentSoft: '#E0F2FE', accentText: '#0C4A6E' },
};

const isProbabilityStage = (stage: StageQuestion) =>
  stage.chapter === 14 || `${stage.field} ${stage.title}`.includes('確率');
const ALL_STAGES: StageQuestion[] = [
  ...BASE_STAGES,
  ...(EXTRA_MATH_STAGES as StageQuestion[]),
  ...(ULTIMATE_MATH_STAGES as StageQuestion[]),
].filter((stage) => !isProbabilityStage(stage));
const STAGE_BY_REVIEW_ID = new Map<string, StageQuestion>(
  ALL_STAGES.map((stage) => [getReviewStageId(stage), stage]),
);
const STAGE_ID_BY_NUMBER = new Map<number, string>(
  ALL_STAGES.map((stage) => [stage.stage, getReviewStageId(stage)]),
);
const KNOWN_STAGE_NUMBERS = new Set(ALL_STAGES.map((stage) => stage.stage));

const cleanStageCitation = (universityTag: string): string =>
  universityTag
    .replace(/\s*過去問類題\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/（\s+/g, '（')
    .replace(/\s+）/g, '）')
    .replace(/（\s*）/g, '')
    .trim();

const getStageUniversityLabel = (universityTag: string): string => {
  const cleanedCitation = cleanStageCitation(universityTag);
  const citationMatch = cleanedCitation.match(/^引用：軽井沢IC研究所（(.+?)）$/);
  if (!citationMatch) return cleanedCitation;

  const sourceDetails = citationMatch[1];
  const year = sourceDetails.match(/20\d{2}年度/)?.[0];
  const university = sourceDetails
    .replace(year ?? '', '')
    .replace(/[（）()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return `${university}${year ? `（${year}）` : ''} 出題傾向問題（参考：碓氷軽井沢IC数学教育研究所）`;
};

const getStageCitationHeader = (universityTag: string): string => {
  const label = getStageUniversityLabel(universityTag);
  return label.includes('参考：碓氷軽井沢IC数学教育研究所') ? `引用：${label}` : label;
};

export const MathPastExamSection: React.FC<MathPastExamSectionProps> = ({
  targetUniversities = [],
  initialView = 'courses',
  savedGuidelineCount: propsSavedGuidelineCount,
}) => {
  const isDaytime = !useAutoTimeTheme();

  const [watchedVideoIds, setWatchedVideoIds] = useState<string[]>([]);
  const [videoCategoryFilter, setVideoCategoryFilter] = useState<'すべて' | '微分積分' | '線形代数' | '微分方程式' | '確率統計'>('すべて');

  useEffect(() => {
    let cancelled = false;
    const loadWatchedVideos = async () => {
      try {
        const raw = await AsyncStorage.getItem(WATCHED_VIDEOS_STORAGE_KEY);
        if (cancelled || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setWatchedVideoIds(parsed.filter((id): id is string => typeof id === 'string'));
        }
      } catch {}
    };

    void loadWatchedVideos();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleWatchedVideo = async (videoId: string) => {
    const next = watchedVideoIds.includes(videoId)
      ? watchedVideoIds.filter((id) => id !== videoId)
      : [...watchedVideoIds, videoId];
    setWatchedVideoIds(next);
    try {
      await AsyncStorage.setItem(WATCHED_VIDEOS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const [selectedDifficulty, setSelectedDifficulty] = React.useState<CourseDifficulty | null>(null);
  const [selectedChapter, setSelectedChapter] = React.useState<string>('ALL');
  const [clearedStages, setClearedStages] = React.useState<number[]>([]);
  const [attemptedStageIds, setAttemptedStageIds] = React.useState<string[]>([]);
  const [activeStage, setActiveStage] = React.useState<StageQuestion | null>(null);
  const [selectedChoice, setSelectedChoice] = React.useState<number | null>(null);
  const [showHint, setShowHint] = React.useState<boolean>(false);
  const [pinnedStageIds, setPinnedStageIds] = React.useState<string[]>([]);
  const [wrongStageIds, setWrongStageIds] = React.useState<string[]>([]);
  const [reviewStorageStatus, setReviewStorageStatus] = React.useState<ReviewStorageStatus>('loading');
  const [reviewStorageError, setReviewStorageError] = React.useState<string | null>(null);
  const [reviewDataWarning, setReviewDataWarning] = React.useState<string | null>(null);
  const [reviewMode, setReviewMode] = React.useState(false);
  const [reviewQueue, setReviewQueue] = React.useState<StageQuestion[]>([]);
  const [reviewIndex, setReviewIndex] = React.useState(0);
  const [reviewComplete, setReviewComplete] = React.useState(false);
  const [reviewCorrectCount, setReviewCorrectCount] = React.useState(0);
  const [reviewHadMistake, setReviewHadMistake] = React.useState(false);
  const [localTargetUniversities, setLocalTargetUniversities] = React.useState<string[]>([]);
  const reviewWriteQueue = React.useRef<Promise<void>>(Promise.resolve());

  React.useEffect(() => {
    let cancelled = false;
    const loadTargetUniversitiesAsync = async () => {
      try {
        const raw = await AsyncStorage.getItem(TARGET_UNIVERSITIES_KEY);
        if (cancelled || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setLocalTargetUniversities(parsed.filter((item): item is string => typeof item === 'string'));
        }
      } catch {}
    };
    void loadTargetUniversitiesAsync();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;

    const loadReviewStages = async () => {
      try {
        const raw = await AsyncStorage.getItem(REVIEW_STORAGE_KEY);
        if (cancelled) return;

        if (!raw) {
          setReviewStorageStatus('ready');
          return;
        }

        const parsed: unknown = JSON.parse(raw);
        let storedPinnedIds: string[];
        let storedWrongIds: string[] = [];
        let storedAttemptedIds: string[] = [];
        let storedClearedStages: number[] = [];

        if (isStringArray(parsed)) {
          storedPinnedIds = parsed;
        } else if (isPersistedMathReviewData(parsed)) {
          storedPinnedIds = parsed.pinnedStageIds;
          storedWrongIds = parsed.wrongStageIds;
          storedAttemptedIds = parsed.attemptedStageIds;
          storedClearedStages = parsed.clearedStages;
        } else {
          throw new Error('Stored math review data has an unsupported format.');
        }

        const normalizeIds = (ids: string[]) =>
          [...new Set(ids)].filter((id) => STAGE_BY_REVIEW_ID.has(id));
        const uniquePinnedIds = normalizeIds(storedPinnedIds);
        const uniqueWrongIds = normalizeIds(storedWrongIds);
        const uniqueAttemptedIds = normalizeIds(storedAttemptedIds);
        const uniqueClearedStages = [...new Set(storedClearedStages)]
          .filter((stage) => KNOWN_STAGE_NUMBERS.has(stage));
        const attemptedFromCleared = uniqueClearedStages
          .map((stage) => STAGE_ID_BY_NUMBER.get(stage))
          .filter((id): id is string => id !== undefined);
        const allAttemptedIds = [...new Set([...uniqueAttemptedIds, ...attemptedFromCleared])];

        if (
          uniquePinnedIds.length !== storedPinnedIds.length
          || uniqueWrongIds.length !== storedWrongIds.length
          || uniqueAttemptedIds.length !== storedAttemptedIds.length
          || uniqueClearedStages.length !== storedClearedStages.length
        ) {
          setReviewDataWarning('一部の重複または現在出題できない問題を整理しました。');
        }
        setPinnedStageIds((current) => [...new Set([...uniquePinnedIds, ...current])]);
        setWrongStageIds((current) => [...new Set([...uniqueWrongIds, ...current])]);
        setAttemptedStageIds((current) => [...new Set([...allAttemptedIds, ...current])]);
        setClearedStages((current) => [...new Set([...uniqueClearedStages, ...current])]);
        setReviewStorageStatus('ready');
      } catch (error) {
        if (cancelled) return;
        console.error('Failed to load math review stages from AsyncStorage.', error);
        setReviewStorageError('復習リストを読み込めませんでした。復習データは端末に保存されていない可能性があります。');
        setReviewStorageStatus('error');
      }
    };

    void loadReviewStages();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (reviewStorageStatus !== 'ready') return;

    const snapshot: PersistedMathReviewData = {
      version: 1,
      pinnedStageIds,
      wrongStageIds,
      attemptedStageIds,
      clearedStages,
    };
    reviewWriteQueue.current = reviewWriteQueue.current
      .then(() => AsyncStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(snapshot)))
      .then(() => setReviewStorageError(null))
      .catch((error: unknown) => {
        console.error('Failed to save math review stages to AsyncStorage.', error);
        setReviewStorageError('復習リストを保存できませんでした。端末のストレージを確認してください。');
      });
  }, [pinnedStageIds, wrongStageIds, attemptedStageIds, clearedStages, reviewStorageStatus]);

  const clearedSet = React.useMemo(() => new Set(clearedStages), [clearedStages]);
  const attemptedSet = React.useMemo(() => new Set(attemptedStageIds), [attemptedStageIds]);
  const reviewStageIds = React.useMemo(
    () => [...new Set([...wrongStageIds, ...pinnedStageIds])],
    [wrongStageIds, pinnedStageIds],
  );
  const reviewStages = React.useMemo(
    () => reviewStageIds
      .map((id) => STAGE_BY_REVIEW_ID.get(id))
      .filter((stage): stage is StageQuestion => stage !== undefined),
    [reviewStageIds],
  );

  const nonProbStages = React.useMemo(() => ALL_STAGES, []);

  const courseConfigs = React.useMemo(() => [
    {
      key: 'STANDARD' as const,
      title: 'STANDARD',
      badgeLabel: '基礎〜標準',
      accent: '#10B981',
      badgeBg: 'rgba(16, 185, 129, 0.14)',
      descPrefix: '基礎標準',
      topicSummary: '微積・線形ほか',
    },
    {
      key: 'ADVANCED' as const,
      title: 'ADVANCED',
      badgeLabel: '応用〜入試標準',
      accent: '#F59E0B',
      badgeBg: 'rgba(245, 158, 11, 0.14)',
      descPrefix: '入試標準',
      topicSummary: '微積・線形ほか',
    },
    {
      key: 'MASTER' as const,
      title: 'MASTER',
      badgeLabel: '難関大実践',
      accent: '#EF4444',
      badgeBg: 'rgba(239, 68, 68, 0.14)',
      descPrefix: '難関大実践',
      topicSummary: '微積・線形ほか',
    },
    {
      key: 'EXTRA' as const,
      title: 'EXTRA',
      badgeLabel: '応用数学',
      accent: '#8B5CF6',
      badgeBg: 'rgba(139, 92, 246, 0.14)',
      descPrefix: '応用数学',
      topicSummary: '複素解析・フーリエほか',
    },
    {
      key: 'ULTIMATE' as const,
      title: 'ULTIMATE',
      badgeLabel: '最難関・旧帝大上位',
      accent: '#0284C7',
      badgeBg: 'rgba(2, 132, 199, 0.14)',
      descPrefix: '最難関実践',
      topicSummary: '微積・線形・微分方程式・複素解析',
    },
  ], []);

  const combinedTargetUniversities = React.useMemo(() => {
    return [...new Set([...targetUniversities, ...localTargetUniversities])]
      .map((u) => u.trim())
      .filter(Boolean);
  }, [targetUniversities, localTargetUniversities]);
  const isStandardUnlocked = true;
  const isAdvancedUnlocked = true;
  const isMasterUnlocked = true;
  const isExtraUnlocked = true;

  // ULTIMATE: STANDARD, ADVANCED, MASTER全問クリアで開放
  const standardStagesList = nonProbStages.filter((s) => s.difficulty === 'STANDARD');
  const advancedStagesList = nonProbStages.filter((s) => s.difficulty === 'ADVANCED');
  const masterStagesList = nonProbStages.filter((s) => s.difficulty === 'MASTER');
  const isStandardCleared = standardStagesList.length > 0 && standardStagesList.every((s) => clearedSet.has(s.stage));
  const isAdvancedCleared = advancedStagesList.length > 0 && advancedStagesList.every((s) => clearedSet.has(s.stage));
  const isMasterCleared = masterStagesList.length > 0 && masterStagesList.every((s) => clearedSet.has(s.stage));
  const isUltimateUnlocked = isStandardCleared && isAdvancedCleared && isMasterCleared;
  const remainingBaseCoursesCount = Math.max(0, (standardStagesList.length + advancedStagesList.length + masterStagesList.length) - (standardStagesList.filter(s => clearedSet.has(s.stage)).length + advancedStagesList.filter(s => clearedSet.has(s.stage)).length + masterStagesList.filter(s => clearedSet.has(s.stage)).length));

  const difficultyCards = React.useMemo(() => {
    return courseConfigs.map((cfg) => {
      const list = nonProbStages.filter((s) => s.difficulty === cfg.key);
      const clearedCount = list.filter((s) => clearedSet.has(s.stage)).length;
      const fieldsCount = new Set(list.map((s: any) => s.field)).size;
      const courseLevel = Math.max(1, Math.floor(clearedCount / 3) + 1);
      return {
        ...cfg,
        totalCount: list.length,
        clearedCount,
        courseLevel,
        subtitle: `全${fieldsCount}分野（${cfg.topicSummary}）の${cfg.descPrefix}（全${list.length}問）`,
      };
    });
  }, [nonProbStages, clearedSet, courseConfigs]);

  const activeCourseObj = React.useMemo(
    () => difficultyCards.find((c) => c.key === selectedDifficulty) ?? difficultyCards[0],
    [difficultyCards, selectedDifficulty]
  );
  const activeStageCourseObj = activeStage
    ? difficultyCards.find((course) => course.key === activeStage.difficulty) ?? activeCourseObj
    : activeCourseObj;

  const activeStages = React.useMemo(() => {
    if (!selectedDifficulty) return [];
    return nonProbStages
      .filter((s) => s.difficulty === selectedDifficulty)
      .sort((a, b) => a.stage - b.stage);
  }, [nonProbStages, selectedDifficulty]);

  const stageDisplayNumberById = React.useMemo(() => {
    const displayNumbers = new Map<string, number>();
    for (const course of courseConfigs) {
      nonProbStages
        .filter((stage) => stage.difficulty === course.key)
        .sort((a, b) => a.stage - b.stage)
        .forEach((stage, index) => {
          displayNumbers.set(getReviewStageId(stage), index + 1);
        });
    }
    return displayNumbers;
  }, [courseConfigs, nonProbStages]);
  const getStageDisplayNumber = (stage: StageQuestion) =>
    stageDisplayNumberById.get(getReviewStageId(stage)) ?? stage.stage;

  const activeClearedCount = React.useMemo(
    () => activeStages.filter((s: any) => clearedSet.has(s.stage)).length,
    [activeStages, clearedSet]
  );

  const totalRatio = activeStages.length > 0 ? (activeClearedCount / activeStages.length) * 100 : 0;
  const routeLabel = targetUniversities.length > 0
    ? `${targetUniversities.slice(0, 2).join('・')} 対策`
    : `${activeCourseObj.title} 演習`;

  const chaptersSummary = React.useMemo(() => {
    const map = new Map<string, { chapter: string; theme: any; total: number; cleared: number; unlocked: boolean }>();
    for (const s of activeStages) {
      const ch = String(s.chapter ?? '1');
      const cur = map.get(ch) ?? {
        chapter: ch,
        theme: (CHAPTER_THEMES as any)[ch] ?? Object.values(CHAPTER_THEMES)[0],
        total: 0,
        cleared: 0,
        unlocked: true,
      };
      cur.total += 1;
      if (clearedSet.has(s.stage)) cur.cleared += 1;
      map.set(ch, cur);
    }
    return Array.from(map.values());
  }, [activeStages, clearedSet]);

  const groupedChapters = React.useMemo(() => {
    const filtered = selectedChapter === 'ALL'
      ? activeStages
      : activeStages.filter((s: any) => String(s.chapter ?? '1') === selectedChapter);
    const groups = new Map<string, { chapter: string; theme: any; stages: StageQuestion[] }>();
    for (const s of filtered) {
      const ch = String(s.chapter ?? '1');
      const cur = groups.get(ch) ?? {
        chapter: ch,
        theme: (CHAPTER_THEMES as any)[ch] ?? Object.values(CHAPTER_THEMES)[0],
        stages: [],
      };
      cur.stages.push(s);
      groups.set(ch, cur);
    }
    return Array.from(groups.values());
  }, [activeStages, selectedChapter]);

  const currentUnlockedStage = React.useMemo(() => {
    const next = activeStages.find((stage) => !attemptedSet.has(getReviewStageId(stage)));
    return next?.stage ?? null;
  }, [activeStages, attemptedSet]);

  const handleOpenStage = (stageObj: StageQuestion) => {
    setActiveStage(stageObj);
    setSelectedChoice(null);
    setShowHint(false);
    setReviewHadMistake(false);
  };

  const handleSelectChoice = (idx: number) => {
    if (!activeStage || selectedChoice !== null || reviewStorageStatus === 'loading') return;
    setSelectedChoice(idx);
    const reviewStageId = getReviewStageId(activeStage);
    setAttemptedStageIds((prev) => (
      prev.includes(reviewStageId) ? prev : [...prev, reviewStageId]
    ));
    if (idx === activeStage.correctIndex) {
      setClearedStages((prev) => (prev.includes(activeStage.stage) ? prev : [...prev, activeStage.stage]));
      setWrongStageIds((prev) => prev.filter((id) => id !== reviewStageId));
      if (reviewMode && !reviewHadMistake) {
        setPinnedStageIds((prev) => prev.filter((id) => id !== reviewStageId));
        setReviewCorrectCount((prev) => prev + 1);
      }
    } else {
      setReviewHadMistake(true);
      setWrongStageIds((prev) => (
        prev.includes(reviewStageId) ? prev : [...prev, reviewStageId]
      ));
    }
  };

  const handleNextStage = () => {
    if (!activeStage) return;
    if (reviewMode) {
      const nextIndex = reviewIndex + 1;
      if (nextIndex < reviewQueue.length) {
        setReviewIndex(nextIndex);
        handleOpenStage(reviewQueue[nextIndex]);
      } else {
        setActiveStage(null);
        setReviewComplete(true);
      }
      return;
    }

    const idx = activeStages.findIndex((s: any) => s.stage === activeStage.stage);
    if (idx !== -1 && idx + 1 < activeStages.length) {
      handleOpenStage(activeStages[idx + 1]);
    } else {
      setActiveStage(null);
    }
  };

  const startReviewSession = () => {
    if (reviewStages.length === 0 || reviewStorageStatus === 'loading') return;
    setSelectedDifficulty(null);
    setReviewQueue(reviewStages);
    setReviewIndex(0);
    setReviewCorrectCount(0);
    setReviewMode(true);
    setReviewComplete(false);
    handleOpenStage(reviewStages[0]);
  };

  const handleCloseQuestion = () => {
    setActiveStage(null);
    setSelectedChoice(null);
    setShowHint(false);
    if (reviewMode || reviewComplete) {
      setReviewMode(false);
      setReviewQueue([]);
      setReviewIndex(0);
      setReviewComplete(false);
      setReviewCorrectCount(0);
      setReviewHadMistake(false);
    }
  };

  const toggleReviewPin = (stage: StageQuestion) => {
    const id = getReviewStageId(stage);
    if (reviewStageIds.includes(id)) {
      setPinnedStageIds((prev) => prev.filter((existingId) => existingId !== id));
      setWrongStageIds((prev) => prev.filter((existingId) => existingId !== id));
      return;
    }
    setPinnedStageIds((prev) => [...prev, id]);
  };

  const renderInlineMathNodes = (
    rawExpr: string,
    daytime: boolean,
    keyPrefix: string,
    baseSize = 17,
    keepSingleLine = false,
  ): React.ReactNode[] => {
    const expr = rawExpr
      .replace(/\\(?:left|right)(?![a-zA-Z])/g, '')
      .replace(/\\[()]/g, '')
      .replace(/('{1,2})\\prime(?![a-zA-Z])/g, (_match, primes: string) => '′'.repeat(primes.length + 1))
      .replace(/\\prime(?![a-zA-Z])/g, '′')
      .replace(/\\partial(?![a-zA-Z])/g, '∂');
    const textColor = daytime ? '#0F172A' : '#FFFFFF';
    const subColor = daytime ? '#475569' : '#E2E8F0';
    const fracLineColor = daytime ? '#0F172A' : '#FFFFFF';

    const readBraced = (s: string, pos: number): [string, number] => {
      while (pos < s.length && s[pos] === ' ') pos++;
      if (pos >= s.length) return ['', pos];
      if (s[pos] !== '{') {
        if (s[pos] === '\\') {
          const m = s.slice(pos).match(/^\\[a-zA-Z]+/);
          if (m) return [m[0], pos + m[0].length];
        }
        return [s[pos], pos + 1];
      }
      let depth = 0;
      const start = pos + 1;
      for (let i = pos; i < s.length; i++) {
        if (s[i] === '{') depth++;
        else if (s[i] === '}') {
          depth--;
          if (depth === 0) return [s.slice(start, i), i + 1];
        }
      }
      return [s.slice(start), s.length];
    };

    const formatSymbols = (s: string) =>
      s
        .replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^}]*)\}/g, '$1')
        .replace(/\\mathcal\{([^}]*)\}/g, '$1')
        .replace(/\\(?:left|right|big|Big|bigg|Bigg)(?![a-zA-Z])/g, '')
        .replace(/\\[,;:!]/g, ' ')
        .replace(/\\ /g, ' ')
        .replace(/\\qquad(?![a-zA-Z])/g, '    ')
        .replace(/\\quad/g, '  ')
        .replace(/\\\{/g, '{')
        .replace(/\\\}/g, '}')
        .replace(/\\(arcsin|arccos|arctan|sinh|cosh|tanh|sin|cos|tan|cot|sec|csc|log|ln|exp|lim|sup|inf|max|min|det|dim|ker|arg|deg|gcd|lcm|rank|tr)(?![a-zA-Z])/g, '$1')
        .replace(/\\infty(?![a-zA-Z])/g, '∞')
        .replace(/\\partial(?![a-zA-Z])/g, '∂')
        .replace(/\\nabla(?![a-zA-Z])/g, '∇')
        .replace(/\\forall(?![a-zA-Z])/g, '∀')
        .replace(/\\exists(?![a-zA-Z])/g, '∃')
        .replace(/\\in(?![a-zA-Z])/g, '∈')
        .replace(/\\notin(?![a-zA-Z])/g, '∉')
        .replace(/\\subseteq(?![a-zA-Z])/g, '⊆')
        .replace(/\\subset(?![a-zA-Z])/g, '⊂')
        .replace(/\\cup(?![a-zA-Z])/g, '∪')
        .replace(/\\cap(?![a-zA-Z])/g, '∩')
        .replace(/\\emptyset(?![a-zA-Z])/g, '∅')
        .replace(/\\mathbb\{R\}/g, 'ℝ')
        .replace(/\\mathbb\{N\}/g, 'ℕ')
        .replace(/\\mathbb\{Z\}/g, 'ℤ')
        .replace(/\\mathbb\{Q\}/g, 'ℚ')
        .replace(/\\mathbb\{C\}/g, 'ℂ')
        .replace(/\\(Longleftrightarrow|iff)(?![a-zA-Z])/g, ' ⇔ ')
        .replace(/\\(Longrightarrow|implies)(?![a-zA-Z])/g, ' ⇒ ')
        .replace(/\\(longrightarrow|to|rightarrow)(?![a-zA-Z])/g, ' → ')
        .replace(/\\leftarrow(?![a-zA-Z])/g, ' ← ')
        .replace(/\\mapsto(?![a-zA-Z])/g, ' ↦ ')
        .replace(/\\alpha(?![a-zA-Z])/g, 'α')
        .replace(/\\beta(?![a-zA-Z])/g, 'β')
        .replace(/\\gamma(?![a-zA-Z])/g, 'γ')
        .replace(/\\Gamma(?![a-zA-Z])/g, 'Γ')
        .replace(/\\delta(?![a-zA-Z])/g, 'δ')
        .replace(/\\Delta(?![a-zA-Z])/g, 'Δ')
        .replace(/\\varepsilon(?![a-zA-Z])/g, 'ε')
        .replace(/\\epsilon(?![a-zA-Z])/g, 'ε')
        .replace(/\\zeta(?![a-zA-Z])/g, 'ζ')
        .replace(/\\eta(?![a-zA-Z])/g, 'η')
        .replace(/\\theta(?![a-zA-Z])/g, 'θ')
        .replace(/\\Theta(?![a-zA-Z])/g, 'Θ')
        .replace(/\\kappa(?![a-zA-Z])/g, 'κ')
        .replace(/\\lambda(?![a-zA-Z])/g, 'λ')
        .replace(/\\Lambda(?![a-zA-Z])/g, 'Λ')
        .replace(/\\mu(?![a-zA-Z])/g, 'μ')
        .replace(/\\nu(?![a-zA-Z])/g, 'ν')
        .replace(/\\xi(?![a-zA-Z])/g, 'ξ')
        .replace(/\\pi(?![a-zA-Z])/g, 'π')
        .replace(/\\Pi(?![a-zA-Z])/g, 'Π')
        .replace(/\\rho(?![a-zA-Z])/g, 'ρ')
        .replace(/\\sigma(?![a-zA-Z])/g, 'σ')
        .replace(/\\Sigma(?![a-zA-Z])/g, 'Σ')
        .replace(/\\tau(?![a-zA-Z])/g, 'τ')
        .replace(/\\phi(?![a-zA-Z])/g, 'φ')
        .replace(/\\varphi(?![a-zA-Z])/g, 'φ')
        .replace(/\\Phi(?![a-zA-Z])/g, 'Φ')
        .replace(/\\chi(?![a-zA-Z])/g, 'χ')
        .replace(/\\psi(?![a-zA-Z])/g, 'ψ')
        .replace(/\\Psi(?![a-zA-Z])/g, 'Ψ')
        .replace(/\\omega(?![a-zA-Z])/g, 'ω')
        .replace(/\\Omega(?![a-zA-Z])/g, 'Ω')
        .replace(/\\cdots(?![a-zA-Z])/g, '⋯')
        .replace(/\\ldots(?![a-zA-Z])/g, '…')
        .replace(/\\vdots(?![a-zA-Z])/g, '⋮')
        .replace(/\\ddots(?![a-zA-Z])/g, '⋱')
        .replace(/\\cdot(?![a-zA-Z])/g, '・')
        .replace(/\\times(?![a-zA-Z])/g, '×')
        .replace(/\\div(?![a-zA-Z])/g, '÷')
        .replace(/\\pm(?![a-zA-Z])/g, '±')
        .replace(/\\mp(?![a-zA-Z])/g, '∓')
        .replace(/\\circ(?![a-zA-Z])/g, '∘')
        .replace(/\\bullet(?![a-zA-Z])/g, '•')
        .replace(/\\oplus(?![a-zA-Z])/g, '⊕')
        .replace(/\\otimes(?![a-zA-Z])/g, '⊗')
        .replace(/\\leq(?![a-zA-Z])/g, '≦')
        .replace(/\\le(?![a-zA-Z])/g, '≦')
        .replace(/\\geq(?![a-zA-Z])/g, '≧')
        .replace(/\\ge(?![a-zA-Z])/g, '≧')
        .replace(/\\neq(?![a-zA-Z])/g, '≠')
        .replace(/\\ne(?![a-zA-Z])/g, '≠')
        .replace(/\\approx(?![a-zA-Z])/g, '≒')
        .replace(/\\equiv(?![a-zA-Z])/g, '≡')
        .replace(/\\sim(?![a-zA-Z])/g, '∼')
        .replace(/\\propto(?![a-zA-Z])/g, '∝')
        .replace(/\\perp(?![a-zA-Z])/g, '⊥')
        .replace(/\\parallel(?![a-zA-Z])/g, '∥')
        .replace(/\\angle(?![a-zA-Z])/g, '∠')
        .replace(/\\triangle(?![a-zA-Z])/g, '△')
        .replace(/\\prime(?![a-zA-Z])/g, '′')
        .replace(/\\iint(?![a-zA-Z])/g, '∬')
        .replace(/\\iiint(?![a-zA-Z])/g, '∭')
        .replace(/\\oint(?![a-zA-Z])/g, '∮')
        .replace(/\\int(?![a-zA-Z])/g, '∫')
        .replace(/\\sum(?![a-zA-Z])/g, 'Σ')
        .replace(/\\prod(?![a-zA-Z])/g, 'Π');

    const nodes: React.ReactNode[] = [];
    let i = 0;
    let buf = '';
    let k = 0;

    const renderMatrixDelimiter = (
      kind: 'paren' | 'bracket' | 'bar' | 'doubleBar' | 'brace' | 'none',
      side: 'left' | 'right',
      key: string
    ): React.ReactNode => {
      if (kind === 'none') return null;
      if (kind === 'paren') {
        return (
          <View key={key} style={{ width: 8, alignSelf: 'stretch', overflow: 'hidden', marginHorizontal: 1 }}>
            <View
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: side === 'left' ? 0 : -8,
                width: 16,
                borderWidth: 1.5,
                borderColor: textColor,
                borderRadius: 999,
              }}
            />
          </View>
        );
      }
      if (kind === 'bar' || kind === 'doubleBar') {
        return (
          <View
            key={key}
            style={{
              width: kind === 'doubleBar' ? 7 : 3,
              alignSelf: 'stretch',
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingHorizontal: kind === 'doubleBar' ? 1 : 0,
            }}
          >
            <View style={{ width: 1.5, alignSelf: 'stretch', backgroundColor: textColor }} />
            {kind === 'doubleBar' && (
              <View style={{ width: 1.5, alignSelf: 'stretch', backgroundColor: textColor }} />
            )}
          </View>
        );
      }

      const verticalBorder = side === 'left' ? { borderLeftWidth: 1.5 } : { borderRightWidth: 1.5 };
      const roundedBorder = kind === 'brace';
      return (
        <View
          key={key}
          style={{
            width: roundedBorder ? 9 : 7,
            alignSelf: 'stretch',
            justifyContent: 'center',
          }}
        >
          <View
            style={[
              {
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                right: 0,
                borderColor: textColor,
                borderTopWidth: 1.5,
                borderBottomWidth: 1.5,
              },
              verticalBorder,
              roundedBorder && {
                borderTopLeftRadius: side === 'left' ? 999 : 0,
                borderBottomLeftRadius: side === 'left' ? 999 : 0,
                borderTopRightRadius: side === 'right' ? 999 : 0,
                borderBottomRightRadius: side === 'right' ? 999 : 0,
              },
            ]}
          />
          {kind === 'brace' && (
            <View
              style={{
                position: 'absolute',
                top: '50%',
                height: 1.5,
                width: 5,
                backgroundColor: textColor,
                [side === 'left' ? 'left' : 'right']: 0,
              }}
            />
          )}
        </View>
      );
    };

    const flush = () => {
      if (buf) {
        nodes.push(
          <Text
            key={`${keyPrefix}-t-${k++}`}
            style={{
              fontSize: baseSize,
              fontWeight: '700',
              color: textColor,
              lineHeight: Math.round(baseSize * 1.45),
              ...(keepSingleLine ? { flexShrink: 0 } : {}),
            }}
          >
            {formatSymbols(buf)}
          </Text>
        );
        buf = '';
      }
    };

    const findOperatorExpressionEnd = (start: number, integral: boolean): number => {
      const remainder = expr.slice(start);
      if (integral) {
        const differentialPattern =
          /(?:^|[\s,;])\s*(?:\\(?:,|;|:|!|quad|qquad)\s*)*(?:\\mathrm\{d\}|d)\s*(?:\\(?:theta|varphi|phi)|[a-zA-Z])(?=$|[\s,，。;:!?）)\].]|[\u3040-\u30FF\u4E00-\u9FFF])/g;
        let differentialEnd = -1;
        while (differentialPattern.exec(remainder) !== null) {
          differentialEnd = differentialPattern.lastIndex;
        }
        if (differentialEnd !== -1) return start + differentialEnd;
      }

      const suffixIndex = remainder.search(/[\u3040-\u30FF\u4E00-\u9FFF]/);
      return suffixIndex === -1 ? expr.length : start + suffixIndex;
    };

    const renderBoundedOperator = (
      token: string,
      symbol: string,
      kind: 'integral' | 'limit' | 'sum',
      operatorIndex: number,
    ): [React.ReactNode, number] => {
      let nextIndex = operatorIndex + token.length;
      let lower = '';
      let upper = '';
      for (let pass = 0; pass < 2; pass++) {
        while (nextIndex < expr.length && expr[nextIndex] === ' ') nextIndex++;
        if (expr[nextIndex] === '_') {
          [lower, nextIndex] = readBraced(expr, nextIndex + 1);
        } else if (expr[nextIndex] === '^') {
          [upper, nextIndex] = readBraced(expr, nextIndex + 1);
        }
      }

      const expressionEnd = findOperatorExpressionEnd(nextIndex, kind === 'integral');
      const expression = expr.slice(nextIndex, expressionEnd).trimStart();
      const differentialMatch = kind === 'integral'
        ? expression.match(/(?:\\mathrm\{d\}|d)\s*(?:\\(?:theta|varphi|phi)|[a-zA-Z])$/)
        : null;
      const integrand = differentialMatch
        ? expression
            .slice(0, differentialMatch.index)
            .replace(/(?:\\(?:,|;|:|!|quad|qquad)|\s)+$/, '')
        : expression;
      const differential = differentialMatch?.[0].replace(/^\\mathrm\{d\}/, 'd');
      const integralFontSize = /\\(?:frac|sqrt|dfrac|tfrac)\b/.test(integrand) ? 36 : 24;
      const integralLineHeight = Math.ceil(integralFontSize * 1.15);
      const operatorNode = kind === 'limit' ? (
        <View style={{ alignItems: 'center', marginHorizontal: 4 }}>
          <Text style={{ fontSize: baseSize, fontWeight: '800', color: textColor, lineHeight: baseSize + 2 }}>
            lim
          </Text>
          {!!lower && (
            <Text style={{ fontSize: Math.max(10, baseSize - 5), fontWeight: '700', color: subColor, lineHeight: Math.max(12, baseSize - 3) }}>
              {formatSymbols(lower)}
            </Text>
          )}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: kind === 'integral' ? 0 : 4 }}>
          {kind === 'integral' ? (
            <Text
              style={{
                marginRight: 4,
                fontFamily: Platform.select({ ios: 'Times New Roman', android: 'serif' }),
                fontStyle: 'italic',
                fontWeight: '400',
                fontSize: integralFontSize,
                lineHeight: integralLineHeight,
                color: textColor,
              }}
            >
              {symbol === '∫' ? '\u222B' : symbol}
            </Text>
          ) : (
            <Text style={{ fontSize: Math.round(baseSize * 1.2), fontWeight: '700', color: textColor, lineHeight: Math.round(baseSize * 1.5) }}>
              {symbol}
            </Text>
          )}
          {(!!upper || !!lower) && (
            <View style={{ justifyContent: 'space-between', marginLeft: 1, height: kind === 'integral' ? integralLineHeight : Math.round(baseSize * 1.45) }}>
              <Text style={{ fontSize: Math.max(10, baseSize - 6), fontWeight: '700', color: subColor, lineHeight: Math.max(11, baseSize - 5) }}>
                {formatSymbols(upper)}
              </Text>
              <Text style={{ fontSize: Math.max(10, baseSize - 6), fontWeight: '700', color: subColor, lineHeight: Math.max(11, baseSize - 5) }}>
                {formatSymbols(lower)}
              </Text>
            </View>
          )}
        </View>
      );

      return [
        <View
          key={`${keyPrefix}-operator-${k++}`}
          style={{ flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center' }}
        >
          {operatorNode}
          {kind === 'integral' ? (
            <>
              {!!integrand && renderInlineMathNodes(integrand, daytime, `${keyPrefix}-operator-integrand-${k}`, baseSize, keepSingleLine)}
              {!!differential && (
                <Text
                  style={{
                    marginLeft: 6,
                    fontFamily: Platform.select({ ios: 'Times New Roman', android: 'serif', default: 'serif' }),
                    fontStyle: 'italic',
                    fontSize: baseSize,
                    fontWeight: '700',
                    color: textColor,
                    lineHeight: Math.round(baseSize * 1.45),
                  }}
                >
                  {formatSymbols(differential)}
                </Text>
              )}
            </>
          ) : (
            !!expression && renderInlineMathNodes(expression, daytime, `${keyPrefix}-operator-expression-${k}`, baseSize, keepSingleLine)
          )}
        </View>,
        expressionEnd,
      ];
    };

    while (i < expr.length) {
      const matrixStart = expr.slice(i).match(/^\\begin\{(pmatrix|bmatrix|vmatrix|Bmatrix|Vmatrix|matrix)\}/);
      if (matrixStart) {
        const environment = matrixStart[1];
        const endTag = `\\end{${environment}}`;
        const endIdx = expr.indexOf(endTag, i + matrixStart[0].length);
        if (endIdx !== -1) {
          flush();
          const rows = expr
            .slice(i + matrixStart[0].length, endIdx)
            .trim()
            .split(/\\\\/)
            .map((row) => row.split('&').map((cell) => cell.trim()));
          const delimiterKind = {
            pmatrix: 'paren',
            bmatrix: 'bracket',
            vmatrix: 'bar',
            Bmatrix: 'brace',
            Vmatrix: 'doubleBar',
            matrix: 'none',
          }[environment] as 'paren' | 'bracket' | 'bar' | 'doubleBar' | 'brace' | 'none';
          nodes.push(
            <View key={`${keyPrefix}-matrix-${k++}`} style={{ flexDirection: 'row', alignItems: 'stretch', marginHorizontal: 4 }}>
              {renderMatrixDelimiter(delimiterKind, 'left', `${keyPrefix}-matrix-left-${k}`)}
              <View style={{ paddingHorizontal: 5, paddingVertical: 2, gap: 3, justifyContent: 'center' }}>
                {rows.map((row, rowIdx) => (
                  <View key={rowIdx} style={{ flexDirection: 'row', justifyContent: 'center', gap: 10 }}>
                    {row.map((cell, cellIdx) => (
                      <View key={cellIdx} style={{ minWidth: 18, alignItems: 'center' }}>
                        {renderInlineMathNodes(cell, daytime, `${keyPrefix}-m-${k}-${rowIdx}-${cellIdx}`, baseSize - 2, keepSingleLine)}
                      </View>
                    ))}
                  </View>
                ))}
              </View>
              {renderMatrixDelimiter(delimiterKind, 'right', `${keyPrefix}-matrix-right-${k}`)}
            </View>
          );
          i = endIdx + endTag.length;
          continue;
        }
      }

      if (expr[i] === '|') {
        const closingPipe = expr.indexOf('|', i + 1);
        if (closingPipe !== -1) {
          flush();
          const innerExpression = expr.slice(i + 1, closingPipe);
          nodes.push(
            <View
              key={`${keyPrefix}-absolute-${k++}`}
              style={{ flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'stretch', paddingVertical: 1 }}
            >
              <View style={{ width: 1.5, alignSelf: 'stretch', backgroundColor: textColor, marginHorizontal: 3 }} />
              <View style={{ flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center' }}>
                {renderInlineMathNodes(
                  innerExpression,
                  daytime,
                  `${keyPrefix}-absolute-content-${k}`,
                  baseSize,
                  true,
                )}
              </View>
              <View style={{ width: 1.5, alignSelf: 'stretch', backgroundColor: textColor, marginHorizontal: 3 }} />
            </View>,
          );
          i = closingPipe + 1;
          continue;
        }
      }

      const functionName = expr.slice(i).match(/^(?:\\(?:arcsin|arccos|arctan|sinh|cosh|tanh|sin|cos|tan|log|ln|exp|det|dim|ker|arg|max|min|sup|inf|rank|tr)\b|[a-zA-Z]+)/);
      if (functionName) {
        let openParen = i + functionName[0].length;
        while (
          expr[openParen] === '^' ||
          expr[openParen] === '_' ||
          expr[openParen] === "'" ||
          expr[openParen] === '′'
        ) {
          if (expr[openParen] === "'" || expr[openParen] === '′') {
            openParen++;
          } else {
            [, openParen] = readBraced(expr, openParen + 1);
          }
        }
        if (expr[openParen] === '(') {
          let depth = 0;
          let closeParen = -1;
          for (let cursor = openParen; cursor < expr.length; cursor++) {
            if (expr[cursor] === '(') depth++;
            else if (expr[cursor] === ')') {
              depth--;
              if (depth === 0) {
                closeParen = cursor + 1;
                break;
              }
            }
          }

          if (closeParen !== -1) {
            const equality = expr.slice(closeParen).match(/^\s*=\s*[+-]?\d+(?:\.\d+)?/);
            const groupEnd = equality ? closeParen + equality[0].length : closeParen;
            flush();
            nodes.push(
              <View
                key={`${keyPrefix}-function-${k++}`}
                style={{ flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center' }}
              >
                {renderInlineMathNodes(
                  expr.slice(i, openParen),
                  daytime,
                  `${keyPrefix}-function-head-${k}`,
                  baseSize,
                  keepSingleLine,
                )}
                {renderInlineMathNodes(
                  expr.slice(openParen, closeParen),
                  daytime,
                  `${keyPrefix}-function-argument-${k}`,
                  baseSize,
                  keepSingleLine,
                )}
                {groupEnd > closeParen &&
                  renderInlineMathNodes(
                    expr.slice(closeParen, groupEnd),
                    daytime,
                    `${keyPrefix}-function-equality-${k}`,
                    baseSize,
                    keepSingleLine,
                  )}
              </View>,
            );
            i = groupEnd;
            continue;
          }
        }
      }

      if (/^\\lim(?![a-zA-Z])/.test(expr.slice(i))) {
        flush();
        const [operatorNode, nextIndex] = renderBoundedOperator('\\lim', 'lim', 'limit', i);
        nodes.push(operatorNode);
        i = nextIndex;
      } else if (/^(?:\\(?:iiint|iint|oint|int)(?![a-zA-Z])|[∫∬∭∮])/.test(expr.slice(i))) {
        flush();
        const operatorMatch = expr.slice(i).match(/^(?:\\(iiint|iint|oint|int)(?![a-zA-Z])|[∫∬∭∮])/)!;
        const command = operatorMatch[1] ?? '';
        const integralSymbols: Record<string, string> = {
          int: '∫',
          iint: '∬',
          iiint: '∭',
          oint: '∮',
        };
        const symbol = operatorMatch[0].startsWith('\\')
          ? (integralSymbols[command] ?? '∫')
          : operatorMatch[0];
        const [operatorNode, nextIndex] = renderBoundedOperator(
          operatorMatch[0],
          symbol,
          'integral',
          i,
        );
        nodes.push(operatorNode);
        i = nextIndex;
      } else if (/^(?:\\(?:sum|prod)(?![a-zA-Z])|[ΣΠ∑∏])/.test(expr.slice(i))) {
        flush();
        const operatorMatch = expr.slice(i).match(/^(?:\\(?:sum|prod)(?![a-zA-Z])|[ΣΠ∑∏])/);
        const token = operatorMatch?.[0] ?? expr[i];
        const symbol = token === '\\sum' || token === 'Σ' || token === '∑' ? 'Σ' : 'Π';
        const [operatorNode, nextIndex] = renderBoundedOperator(token, symbol, 'sum', i);
        nodes.push(operatorNode);
        i = nextIndex;
      } else if (/^\\[dt]?frac(?![a-zA-Z])/.test(expr.slice(i))) {
        flush();
        const m = expr.slice(i).match(/^\\[dt]?frac/)!;
        const [num, afterNum] = readBraced(expr, i + m[0].length);
        const [den, afterDen] = readBraced(expr, afterNum);
        const fracSize = Math.max(13, baseSize - 2);
        nodes.push(
          <View key={`${keyPrefix}-frac-${k++}`} style={{ alignItems: 'center', marginHorizontal: 5, paddingHorizontal: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
              {renderInlineMathNodes(num, daytime, `${keyPrefix}-fn-${k}`, fracSize, keepSingleLine)}
            </View>
            <View style={{ height: 1.5, alignSelf: 'stretch', backgroundColor: fracLineColor, marginVertical: 2 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
              {renderInlineMathNodes(den, daytime, `${keyPrefix}-fd-${k}`, fracSize, keepSingleLine)}
            </View>
          </View>
        );
        i = afterDen;
      } else if (/^\\sqrt(?![a-zA-Z])/.test(expr.slice(i))) {
        flush();
        let nextIdx = i + 5;
        let deg = '';
        if (expr[nextIdx] === '[') {
          const closeBracket = expr.indexOf(']', nextIdx);
          if (closeBracket !== -1) {
            deg = expr.slice(nextIdx + 1, closeBracket);
            nextIdx = closeBracket + 1;
          }
        }
        const [rad, afterRad] = readBraced(expr, nextIdx);
        const radSize = Math.max(13, baseSize - 1);
        nodes.push(
          <View key={`${keyPrefix}-sqrt-${k++}`} style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: 2 }}>
            {!!deg && (
              <Text style={{ fontSize: Math.max(10, baseSize - 6), fontWeight: '800', color: textColor, marginBottom: 8 }}>
                {formatSymbols(deg)}
              </Text>
            )}
            <Text style={{ fontSize: baseSize + 1, fontWeight: '800', color: textColor }}>√</Text>
            <View style={{ borderTopWidth: 1.5, borderTopColor: fracLineColor, paddingHorizontal: 3, flexDirection: 'row', alignItems: 'center' }}>
              {renderInlineMathNodes(rad, daytime, `${keyPrefix}-sq-${k}`, radSize, keepSingleLine)}
            </View>
          </View>
        );
        i = afterRad;
      } else if (expr[i] === '^') {
        flush();
        const [sup, nextIdx] = readBraced(expr, i + 1);
        const supSize = Math.max(10, Math.round(baseSize * 0.68));
        nodes.push(
          <View
            key={`${keyPrefix}-sup-${k++}`}
            style={{
              alignSelf: 'flex-start',
              marginTop: -Math.round(baseSize * 0.28),
              marginLeft: 1,
              marginRight: 2,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            {renderInlineMathNodes(sup, daytime, `${keyPrefix}-sp-${k}`, supSize, keepSingleLine)}
          </View>
        );
        i = nextIdx;
      } else if (expr[i] === '_') {
        flush();
        const [sub, nextIdx] = readBraced(expr, i + 1);
        const subSize = Math.max(10, Math.round(baseSize * 0.68));
        nodes.push(
          <View
            key={`${keyPrefix}-sub-${k++}`}
            style={{
              alignSelf: 'flex-end',
              marginBottom: -Math.round(baseSize * 0.18),
              marginLeft: 1,
              marginRight: 2,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            {renderInlineMathNodes(sub, daytime, `${keyPrefix}-sb-${k}`, subSize, keepSingleLine)}
          </View>
        );
        i = nextIdx;
      } else {
        buf += expr[i];
        i++;
      }
    }
    flush();
    return nodes;
  };

  const renderReadableMathBlock = (rawText: string, daytime: boolean) => {
    if (!rawText) return null;

    const paragraphs = rawText
      .replace(/,\s*(?:\\\s*)?(?=[a-zA-Z](?:['′]*\s*)?\([^)]*\)\s*=)/g, ',\n')
      .split(/\n+/);
    return (
      <View style={{ gap: 10 }}>
        {paragraphs.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) return null;
          const hasJapanese = /[\u3040-\u30FF\u4E00-\u9FFF]/.test(trimmed);
          const hasMathCmd = /\\([a-zA-Z]+)|[\^_]/.test(trimmed);
          const largeOperator = /\\(?:iiint|iint|oint|int|sum|prod|lim)\b|[∫∬∭∮∑∏ΣΠ]/.exec(trimmed);
          const isStandaloneFormula = !hasJapanese && (hasMathCmd || !!largeOperator);

          if (hasJapanese && largeOperator) {
            const operatorIndex = largeOperator.index;
            const afterOperator = trimmed.slice(operatorIndex);
            const suffixIndex = afterOperator.search(/[\u3040-\u30FF\u4E00-\u9FFF]/);
            const formulaText = (suffixIndex === -1
              ? afterOperator
              : afterOperator.slice(0, suffixIndex)
            )
              .trim()
              .replace(
                /(\([^()]*\)|[a-zA-Z](?:\^(?:\{[^{}]*\}|\d+))?|\d+)\s*\/\s*(\([^()]*\)|[a-zA-Z]|\d+)(?=\s|$|[,，。])/g,
                (_match, numerator: string, denominator: string) =>
                  String.raw`\frac{${numerator}}{${denominator}}`,
              );
            const prefix = trimmed.slice(0, operatorIndex).trim();
            const suffix = suffixIndex === -1
              ? ''
              : afterOperator.slice(suffixIndex).trim();

            return (
              <View key={idx} style={{ gap: 4 }}>
                {!!prefix && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
                    {renderInlineMathNodes(prefix, daytime, `line-${idx}-prefix`, 16)}
                  </View>
                )}
                <View
                  style={{
                    alignSelf: 'flex-start',
                    flexDirection: 'row',
                    flexWrap: 'nowrap',
                    alignItems: 'center',
                    paddingVertical: 2,
                  }}
                >
                  {renderInlineMathNodes(formulaText, daytime, `line-${idx}-formula`, 16)}
                </View>
                {!!suffix && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
                    {renderInlineMathNodes(suffix, daytime, `line-${idx}-suffix`, 16)}
                  </View>
                )}
              </View>
            );
          }

          if (isStandaloneFormula) {
            return (
              <View
                key={idx}
                style={{
                  flexDirection: 'row',
                  flexWrap: largeOperator ? 'nowrap' : 'wrap',
                  alignItems: 'center',
                  paddingVertical: 2,
                }}
              >
                {renderInlineMathNodes(trimmed, daytime, `math-${idx}`, 18)}
              </View>
            );
          }

          return (
            <View key={idx} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
              {renderInlineMathNodes(trimmed, daytime, `line-${idx}`, 16)}
            </View>
          );
        })}
      </View>
    );
  };

  const renderChoiceMath = (choiceText: string, daytime: boolean) => {
    if (!choiceText) return null;
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', paddingVertical: 2 }}>
        {renderInlineMathNodes(choiceText.trim(), daytime, 'choice', 14, true)}
      </View>
    );
  };

  const activeStageReviewId = activeStage ? getReviewStageId(activeStage) : null;
  const activeStagePinned = activeStageReviewId
    ? reviewStageIds.includes(activeStageReviewId)
    : false;
  const reviewMasteredCurrentStage = Boolean(
    reviewMode &&
    activeStage &&
    selectedChoice === activeStage.correctIndex &&
    !reviewHadMistake &&
    !activeStagePinned
  );

  if (initialView === 'videos') {
    return (
      <View style={[styles.root, isDaytime && { backgroundColor: '#F8FAFC' }]}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: isDaytime ? '#0F172A' : '#F8FAFC' }}>
              🎬 おすすめYouTubeチャンネル
            </Text>
            <Text style={{ fontSize: 13, color: isDaytime ? '#64748B' : '#94A3B8', marginTop: 4 }}>
              大学数学・高専編入数学の解説で定評のあるYouTubeチャンネル（講師のページ）へ直接アクセスできます。
            </Text>
          </View>

          {/* チャンネルカード一覧 */}
          <View style={{ gap: 14 }}>
            {MATH_YOUTUBE_CHANNELS.map((ch) => {
              return (
                <View
                  key={ch.id}
                  style={{
                    backgroundColor: isDaytime ? '#FFFFFF' : '#1E293B',
                    borderRadius: 16,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isDaytime ? '#E2E8F0' : '#334155',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: isDaytime ? 0.05 : 0.3,
                    shadowRadius: 2,
                    elevation: 2,
                  }}
                >
                  <View style={{ marginBottom: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: isDaytime ? '#0284C7' : '#38BDF8' }}>
                        {ch.subtitle}
                      </Text>
                      {ch.subscriberNote && (
                        <View style={{ backgroundColor: isDaytime ? '#EFF6FF' : '#1E3A8A', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: isDaytime ? '#1D4ED8' : '#93C5FD' }}>
                            {ch.subscriberNote}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: isDaytime ? '#0F172A' : '#F8FAFC', marginBottom: 8, lineHeight: 22 }}>
                      {ch.channelName}
                    </Text>

                    {/* 得意分野タグピル型 */}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      {ch.tags.map((tag) => (
                        <View
                          key={tag}
                          style={{
                            backgroundColor: isDaytime ? '#F1F5F9' : '#334155',
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 999,
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '700', color: isDaytime ? '#475569' : '#CBD5E1' }}>
                            {tag}
                          </Text>
                        </View>
                      ))}
                    </View>

                    <Text style={{ fontSize: 13, color: isDaytime ? '#64748B' : '#94A3B8', lineHeight: 20 }}>
                      {ch.description}
                    </Text>
                  </View>

                  {/* チャンネルを開くボタン */}
                  <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: isDaytime ? '#F1F5F9' : '#334155', alignItems: 'flex-end' }}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        void Linking.openURL(ch.url).catch(() => {
                          Alert.alert('リンクを開けませんでした', 'YouTubeチャンネルのページを開けません。');
                        });
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: isDaytime ? '#2563EB' : '#3B82F6',
                        paddingHorizontal: 16,
                        paddingVertical: 9,
                        borderRadius: 10,
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF', marginRight: 4 }}>
                        チャンネルを開く ↗
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
          {/* 補助ボタン：YouTubeで検索カード */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              void Linking.openURL('https://www.youtube.com/results?search_query=%E5%A4%A7%E5%AD%A6%E7%B7%A8%E5%85%A5+%E6%95%B0%E5%AD%A6+%E8%A7%A3%E8%AA%AC').catch(() => {
                Alert.alert('リンクを開けませんでした', 'YouTubeでの検索ページを開けません。');
              });
            }}
            style={{
              backgroundColor: isDaytime ? '#EFF6FF' : '#1E3A8A',
              borderRadius: 16,
              padding: 18,
              borderWidth: 1,
              borderColor: isDaytime ? '#BFDBFE' : '#3B82F6',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: isDaytime ? 0.05 : 0.3,
              shadowRadius: 2,
              elevation: 2,
              marginTop: 16,
              marginBottom: 40,
            }}
          >
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: isDaytime ? '#1E40AF' : '#93C5FD', marginBottom: 4 }}>
                YouTubeで『大学編入 数学 解説』を検索する ↗
              </Text>
              <Text style={{ fontSize: 13, color: isDaytime ? '#3B82F6' : '#BFDBFE', lineHeight: 18 }}>
                YouTubeでさらに解説動画を探す
              </Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  if (initialView === 'videos') {
    const filteredVideos = videoCategoryFilter === 'すべて'
      ? MATH_VIDEO_LESSONS
      : MATH_VIDEO_LESSONS.filter((v) => v.category === videoCategoryFilter);

    return (
      <View style={[styles.root, isDaytime && { backgroundColor: '#F8FAFC' }]}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: isDaytime ? '#0F172A' : '#F8FAFC' }}>
              🎬 編入数学 厳選解説動画
            </Text>
            <Text style={{ fontSize: 13, color: isDaytime ? '#64748B' : '#94A3B8', marginTop: 4 }}>
              高専編入試験の合格者が厳選したYouTube解説講義。分野ごとに効率よく総復習しよう！
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingBottom: 12 }}
          >
            {(['すべて', '微分積分', '線形代数', '微分方程式', '確率統計'] as const).map((cat) => {
              const active = videoCategoryFilter === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setVideoCategoryFilter(cat)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 20,
                    backgroundColor: active
                      ? (isDaytime ? '#0F766E' : '#5EEAD4')
                      : (isDaytime ? '#E2E8F0' : '#334155'),
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '700',
                      color: active
                        ? (isDaytime ? '#FFFFFF' : '#0F172A')
                        : (isDaytime ? '#334155' : '#CBD5E1'),
                    }}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Videos List */}
          <View style={{ gap: 14 }}>
            {filteredVideos.map((video) => {
              const isWatched = watchedVideoIds.includes(video.id);
              return (
                <TouchableOpacity
                  key={video.id}
                  accessibilityLabel={`${video.title}をYouTubeで視聴`}
                  accessibilityRole="button"
                  onPress={() => {
                    void Linking.openURL(video.youtubeUrl).catch(() => {
                      Alert.alert('動画を開けませんでした', 'YouTubeアプリまたはブラウザでURLを開けません。');
                    });
                  }}
                  style={{
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: isDaytime ? (isWatched ? '#86EFAC' : '#E2E8F0') : (isWatched ? '#065F46' : '#334155'),
                    backgroundColor: isDaytime ? (isWatched ? '#F0FDF4' : '#FFFFFF') : (isWatched ? '#064E3B' : '#1E293B'),
                    overflow: 'hidden',
                  }}
                >
                  <View style={{ position: 'relative', width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000000' }}>
                    {video.youtubeId ? (
                      <Image
                        accessibilityLabel={`${video.title}のサムネイル`}
                        resizeMode="cover"
                        source={{ uri: video.thumbnailUrl }}
                        style={{ width: '100%', height: '100%' }}
                      />
                    ) : (
                      <View style={{
                        width: '100%',
                        height: '100%',
                        backgroundColor: video.category === '微分積分' ? (isDaytime ? '#065F46' : '#064E3B') :
                                         video.category === '線形代数' ? (isDaytime ? '#1E40AF' : '#1E3A8A') :
                                         video.category === '微分方程式' ? (isDaytime ? '#991B1B' : '#7F1D1D') :
                                         (isDaytime ? '#92400E' : '#78350F'),
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: 12,
                      }}>
                        <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF', textAlign: 'center', marginBottom: 4 }}>
                          {video.category}
                        </Text>
                        <Text numberOfLines={2} style={{ fontSize: 11, fontWeight: '600', color: '#E2E8F0', textAlign: 'center' }}>
                          {video.title}
                        </Text>
                      </View>
                    )}
                    <View
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        width: 50,
                        height: 36,
                        marginLeft: -25,
                        marginTop: -18,
                        borderRadius: 10,
                        backgroundColor: 'rgba(0, 0, 0, 0.7)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>▶</Text>
                    </View>
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 8,
                        right: 8,
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 6,
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                      }}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{video.duration}</Text>
                    </View>
                  </View>

                  <View style={{ padding: 14 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <View
                        style={{
                          paddingHorizontal: 9,
                          paddingVertical: 4,
                          borderRadius: 8,
                          backgroundColor: isDaytime ? '#E0F2FE' : '#1E3A8A',
                        }}
                      >
                        <Text style={{ color: isDaytime ? '#0369A1' : '#93C5FD', fontSize: 11, fontWeight: '700' }}>
                          {video.category}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          void toggleWatchedVideo(video.id);
                        }}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: isWatched ? '#10B981' : (isDaytime ? '#CBD5E1' : '#475569'),
                          backgroundColor: isWatched ? '#10B981' : 'transparent',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: isWatched ? '#FFFFFF' : (isDaytime ? '#475569' : '#CBD5E1'),
                          }}
                        >
                          {isWatched ? '視聴済み ✓' : '視聴済みにする'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <Text
                      numberOfLines={2}
                      style={{
                        fontSize: 15,
                        fontWeight: '800',
                        color: isDaytime ? '#0F172A' : '#F8FAFC',
                        lineHeight: 22,
                      }}
                    >
                      {video.title}
                    </Text>

                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 12,
                        color: isDaytime ? '#64748B' : '#94A3B8',
                        marginTop: 4,
                      }}
                    >
                      チャンネル：{video.channelName}
                    </Text>

                    <Text
                      numberOfLines={2}
                      style={{
                        fontSize: 12,
                        color: isDaytime ? '#475569' : '#CBD5E1',
                        marginTop: 8,
                        lineHeight: 18,
                      }}
                    >
                      💡 {video.description}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>
    );
  }
  if (initialView === 'videos') {
    return (
      <View style={[styles.root, isDaytime && { backgroundColor: '#F8FAFC' }]}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: isDaytime ? '#0F172A' : '#F8FAFC' }}>
              🎬 おすすめYouTubeチャンネル
            </Text>
            <Text style={{ fontSize: 13, color: isDaytime ? '#64748B' : '#94A3B8', marginTop: 4 }}>
              大学数学・高専編入数学の解説で定評のあるYouTubeチャンネル（講師のページ）へ直接アクセスできます。
            </Text>
          </View>

          {/* チャンネルカード一覧 */}
          <View style={{ gap: 14 }}>
            {MATH_YOUTUBE_CHANNELS.map((ch) => {
              return (
                <View
                  key={ch.id}
                  style={{
                    backgroundColor: isDaytime ? '#FFFFFF' : '#1E293B',
                    borderRadius: 16,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isDaytime ? '#E2E8F0' : '#334155',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: isDaytime ? 0.05 : 0.3,
                    shadowRadius: 2,
                    elevation: 2,
                  }}
                >
                  <View style={{ marginBottom: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: isDaytime ? '#0284C7' : '#38BDF8' }}>
                        {ch.subtitle}
                      </Text>
                      {ch.subscriberNote && (
                        <View style={{ backgroundColor: isDaytime ? '#EFF6FF' : '#1E3A8A', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: isDaytime ? '#1D4ED8' : '#93C5FD' }}>
                            {ch.subscriberNote}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: isDaytime ? '#0F172A' : '#F8FAFC', marginBottom: 8, lineHeight: 22 }}>
                      {ch.channelName}
                    </Text>

                    {/* 得意分野タグピル型 */}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      {ch.tags.map((tag) => (
                        <View
                          key={tag}
                          style={{
                            backgroundColor: isDaytime ? '#F1F5F9' : '#334155',
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 999,
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '700', color: isDaytime ? '#475569' : '#CBD5E1' }}>
                            {tag}
                          </Text>
                        </View>
                      ))}
                    </View>

                    <Text style={{ fontSize: 13, color: isDaytime ? '#64748B' : '#94A3B8', lineHeight: 20 }}>
                      {ch.description}
                    </Text>
                  </View>

                  {/* チャンネルを開くボタン */}
                  <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: isDaytime ? '#F1F5F9' : '#334155', alignItems: 'flex-end' }}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        void Linking.openURL(ch.url).catch(() => {
                          Alert.alert('リンクを開けませんでした', 'YouTubeチャンネルのページを開けません。');
                        });
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: isDaytime ? '#2563EB' : '#3B82F6',
                        paddingHorizontal: 16,
                        paddingVertical: 9,
                        borderRadius: 10,
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF', marginRight: 4 }}>
                        チャンネルを開く ↗
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
          {/* 補助ボタン：YouTubeで検索カード */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              void Linking.openURL('https://www.youtube.com/results?search_query=%E5%A4%A7%E5%AD%A6%E7%B7%A8%E5%85%A5+%E6%95%B0%E5%AD%A6+%E8%A7%A3%E8%AA%AC').catch(() => {
                Alert.alert('リンクを開けませんでした', 'YouTubeでの検索ページを開けません。');
              });
            }}
            style={{
              backgroundColor: isDaytime ? '#EFF6FF' : '#1E3A8A',
              borderRadius: 16,
              padding: 18,
              borderWidth: 1,
              borderColor: isDaytime ? '#BFDBFE' : '#3B82F6',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: isDaytime ? 0.05 : 0.3,
              shadowRadius: 2,
              elevation: 2,
              marginTop: 16,
              marginBottom: 120,
            }}
          >
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: isDaytime ? '#1E40AF' : '#93C5FD', marginBottom: 4 }}>
                YouTubeで『大学編入 数学 解説』を検索する ↗
              </Text>
              <Text style={{ fontSize: 12.5, color: isDaytime ? '#64748B' : '#CBD5E1', lineHeight: 18 }}>
                YouTubeの検索結果から、さらに多くの編入数学の解説動画や過去問演習を見つけることができます。
              </Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }


  return (
    <View style={[styles.rootContainer, isDaytime && { backgroundColor: '#F8FAFC' }]}>
      {selectedDifficulty === null ? (
        <ScrollView
          style={{ flex: 1, minHeight: 0 }}
          contentContainerStyle={{ paddingBottom: 120 }}
          keyboardShouldPersistTaps="handled"
          scrollEnabled
          directionalLockEnabled
          canCancelContentTouches
          nestedScrollEnabled
        >
          <View style={diffStyles.cardsStack}>
            <View
              style={[
                diffStyles.reviewBanner,
                reviewStages.length > 0 && diffStyles.reviewBannerActive,
                isDaytime
                  ? reviewStages.length > 0
                    ? { backgroundColor: '#FFF7ED', borderColor: '#FDBA74' }
                    : { backgroundColor: '#FFFFFF', borderColor: '#CBD5E1' }
                  : reviewStages.length > 0
                    ? { backgroundColor: '#2A2118', borderColor: '#9A5B24' }
                    : { backgroundColor: '#1E293B', borderColor: '#475569' },
              ]}
            >
              <Text
                style={[
                  diffStyles.reviewBannerTitle,
                  isDaytime
                    ? reviewStages.length > 0
                      ? { color: '#9A3412' }
                      : { color: '#334155' }
                    : reviewStages.length > 0
                      ? { color: '#FDBA74' }
                      : { color: '#E2E8F0' },
                ]}
              >
                復習モード（要復習：{reviewStages.length}問）
              </Text>
              <Text
                style={[
                  diffStyles.reviewBannerText,
                  isDaytime ? { color: '#64748B' } : { color: '#CBD5E1' },
                ]}
              >
                {reviewStorageStatus === 'loading'
                  ? '復習リストを読み込み中…'
                  : reviewStorageStatus === 'error' && reviewStages.length === 0
                    ? '復習リストを読み込めません。下記のエラーを確認してください。'
                    : reviewStages.length > 0
                      ? '間違えた問題・ピン留めした問題をコース横断で解き直せます。'
                      : '現在、間違えた問題はありません（全問クリア中）'}
              </Text>
              {reviewStages.length > 0 && (
                <Pressable
                  accessibilityRole="button"
                  disabled={reviewStorageStatus === 'loading'}
                  style={({ pressed }) => [
                    diffStyles.reviewStartButton,
                    reviewStorageStatus === 'loading' && { opacity: 0.55 },
                    pressed && { opacity: 0.85 },
                  ]}
                  onPress={startReviewSession}
                >
                  <Text style={[diffStyles.reviewStartText, { color: '#1F2937' }]}>
                    まとめて復習する ▶
                  </Text>
                </Pressable>
              )}
              {reviewStorageError && (
                <Text style={diffStyles.reviewErrorText}>{reviewStorageError}</Text>
              )}
              {reviewDataWarning && (
                <Text style={diffStyles.reviewWarningText}>{reviewDataWarning}</Text>
              )}
            </View>

            {difficultyCards.map((card) => {
              const pct = card.totalCount > 0 ? Math.round((card.clearedCount / card.totalCount) * 100) : 0;
              const isStandard = card.key === 'STANDARD';
              const isAdvanced = card.key === 'ADVANCED';
              const isMaster = card.key === 'MASTER';
              const isExtra = card.key === 'EXTRA';
              const isUltimate = card.key === 'ULTIMATE';
              const isAdvancedLocked = false;
              const isMasterLocked = false;
              const isExtraLocked = false;
              const isLocked = isUltimate && !isUltimateUnlocked;

              return (
                <Pressable
                  key={card.key}
                  style={({ pressed }) => [
                    diffStyles.courseCard,
                    { borderColor: card.accent },
                    isLocked && { backgroundColor: isDaytime ? '#F1F5F9' : '#0F172A', opacity: 0.92 },
                    isDaytime && !isLocked && { backgroundColor: '#FFFFFF', shadowColor: '#0F172A', shadowOpacity: 0.08, elevation: 3 },
                    pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
                  ]}
                  onPress={() => {
                    if (isStandard && false) {
                      Alert.alert(
                        'STANDARD コースはロックされています',
                        'マイページで志望校を登録すると開放されます',
                      );
                      return;
                    }
                    if (isAdvancedLocked) {
                      Alert.alert(
                        'ADVANCED コースはロックされています',
                        '体験記タブで気になる体験記を1件以上お気に入り登録すると開放されます',
                      );
                      return;
                    }
                    if (isMasterLocked) {
                      Alert.alert(
                        'MASTER コースはロックされています',
                        `公式暗記カードで50枚以上覚えると開放されます（現在 ${50}/50 枚）`,
                      );
                      return;
                    }
                    if (isExtraLocked) {
                      Alert.alert(
                        'EXTRA コースはロックされています',
                        'マイページの「募集要項 PDF」から1件以上保存すると開放されます',
                      );
                      return;
                    }
                    if (isUltimate && !isUltimateUnlocked) {
                      Alert.alert(
                        'ULTIMATE コースはロックされています',
                        'STANDARD・ADVANCED・MASTER をすべてクリアすると開放されます',
                      );
                      return;
                    }
                    setSelectedDifficulty(card.key);
                    setSelectedChapter('ALL');
                  }}
                >
                  {/* ロック中オーバーレイ（シンプルで洗練されたロックバッジ表示） */}
                  {isLocked && (
                    <View style={diffStyles.lockOverlayContainer} pointerEvents="none">
                      {/* 半透明ダークオーバーレイ */}
                      <View style={diffStyles.lockBgDark} />

                      {/* 中央のロックバッジ群 */}
                      <View style={diffStyles.lockCenterContent}>
                        {/* LOCKED ピルバッジ */}
                        <View
                          style={[
                            diffStyles.ultimateLockedPill,
                            (isStandard || isAdvanced || isMaster) && {
                              borderColor: isMaster ? '#F87171' : '#38BDF8',
                              backgroundColor: isMaster
                                ? 'rgba(248, 113, 113, 0.15)'
                                : 'rgba(56, 189, 248, 0.15)',
                            },
                            isExtraLocked && {
                              borderColor: '#A78BFA',
                              backgroundColor: 'rgba(167, 139, 250, 0.15)',
                            },
                          ]}
                        >
                          <Text style={diffStyles.ultimateLockedIcon}>🔒</Text>
                          <Text
                            style={[
                              diffStyles.ultimateLockedText,
                              (isStandard || isAdvanced || isMaster) && {
                                color: isMaster ? '#F87171' : '#38BDF8',
                              },
                              isExtraLocked && { color: '#A78BFA' },
                            ]}
                          >
                            {isStandard
                              ? 'STANDARD LOCKED'
                              : isAdvanced
                                ? 'ADVANCED LOCKED'
                                : isMaster
                                  ? 'MASTER LOCKED'
                                  : isExtraLocked
                                    ? 'EXTRA LOCKED'
                                    : 'ULTIMATE LOCKED'}
                          </Text>
                        </View>

                        {/* 解放条件説明バッジ */}
                        <View style={diffStyles.conditionPill}>
                          <Text
                            style={[
                              diffStyles.conditionPillText,
                              (isAdvanced || isMaster || isExtraLocked) && { fontSize: 10 },
                            ]}
                            numberOfLines={1}
                            adjustsFontSizeToFit={true}
                            minimumFontScale={0.85}
                          >
                            {isStandard
                              ? 'マイページで志望校を1校以上登録すると開放'
                              : isAdvanced
                              ? '体験記を1件以上お気に入り登録で開放'
                              : isMaster
                              ? `覚えた公式 50 枚以上で開放（現在 ${50}/50 枚）`
                              : isExtraLocked
                              ? '募集要項PDFを1件以上保存で開放'
                              : `STANDARD・ADVANCED・MASTER 全クリアで開放（残り ${remainingBaseCoursesCount} 問）`}
                          </Text>
                        </View>
                      </View>
                    </View>
                  )}

                  <View style={diffStyles.cardTopRow}>
                    <View style={diffStyles.cardTitleBlock}>
                      <View style={diffStyles.titleLine}>
                        <Text style={[diffStyles.courseTitle, isDaytime && { color: '#0F172A' }]}>
                          {card.title}
                        </Text>
                        <View style={[diffStyles.rankTagPill, { backgroundColor: card.badgeBg, borderColor: card.accent }]}>
                          <Text style={[diffStyles.rankTagText, { color: card.accent }]}>
                            {card.badgeLabel}
                          </Text>
                        </View>
                      </View>
                      <Text style={[diffStyles.courseLevelText, { color: card.accent }]}>
                        Lv {card.courseLevel}
                      </Text>
                    </View>
                  </View>

                  <View style={diffStyles.cardMiddleRow}>
                    <Text style={[diffStyles.courseSub, isDaytime && { color: '#475569' }]} numberOfLines={2}>
                      {card.subtitle}
                    </Text>
                    <View style={[diffStyles.enterPill, { backgroundColor: card.badgeBg, borderColor: card.accent }]}>
                      <Text style={[diffStyles.enterArrow, { color: card.accent }]}>挑戦する ▶</Text>
                    </View>
                  </View>

                  <View style={diffStyles.cardBottomArea}>
                    <View style={diffStyles.countRow}>
                      <Text style={[diffStyles.progressLabel, isDaytime && { color: '#64748B' }]}>達成ステージ</Text>
                      <Text style={[diffStyles.countText, isDaytime && { color: '#475569' }]}>
                        <Text style={[diffStyles.countCurrent, isDaytime && { color: '#0F172A' }]}>{card.clearedCount}</Text>/{card.totalCount}
                      </Text>
                    </View>
                    <View style={[diffStyles.barTrack, isDaytime && { backgroundColor: '#E2E8F0', borderColor: '#CBD5E1' }]}>
                      <View style={[diffStyles.barFill, { width: `${pct}%`, backgroundColor: card.accent }]} />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          style={{ flex: 1, minHeight: 0 }}
          contentContainerStyle={{ paddingBottom: 120 }}
          keyboardShouldPersistTaps="handled"
          scrollEnabled
          directionalLockEnabled
          canCancelContentTouches
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          <View style={diffStyles.backBar}>
            <Pressable
              style={diffStyles.backBtn}
              onPress={() => {
                setSelectedDifficulty(null);
                setSelectedChapter('ALL');
              }}
            >
              <Text style={diffStyles.backBtnText}>◀ 難易度選択へ戻る</Text>
            </Pressable>
            <View style={[diffStyles.activeDiffBadge, { borderColor: activeCourseObj.accent }]}>
              <Text style={[diffStyles.activeDiffBadgeText, { color: activeCourseObj.accent }]}>
                {activeCourseObj.title}（{activeStages.length}問）
              </Text>
            </View>
          </View>

          {/* 1. ヒーローダッシュボード */}
          <View style={[styles.heroCard, isDaytime && { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', shadowOpacity: 0.08, elevation: 3 }]}>
            <View style={styles.heroTopRow}>
              <View>
                <Text style={[styles.heroEyebrow, isDaytime && { color: '#059669' }]}>
                  編入数学の問題演習
                </Text>
              </View>
            </View>

            <View style={styles.progressSection}>
              <View style={styles.progressLabelRow}>
                <Text style={[styles.progressTitle, isDaytime && { color: '#475569' }]}>
                  {activeCourseObj.title} 進捗率
                </Text>
                <Text style={[styles.progressNumbers, isDaytime && { color: '#64748B' }]}>
                  <Text style={[styles.progressCurrent, isDaytime && { color: '#0F172A' }]}>{activeClearedCount}</Text> / {activeStages.length} 問 ({Math.round(totalRatio)}%)
                </Text>
              </View>
              <View style={[styles.progressTrack, isDaytime && { backgroundColor: '#E2E8F0' }]}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.round(totalRatio)}%`, backgroundColor: activeCourseObj.accent },
                  ]}
                />
              </View>
            </View>

            <View style={styles.heroFooter}>
              <View style={[styles.routeBadge, isDaytime && { backgroundColor: '#F1F5F9' }]}>
                <Text style={[styles.routeBadgeText, isDaytime && { color: '#334155' }]}>
                  {routeLabel}
                </Text>
              </View>
              {(() => {
                const nextObj = activeStages.find((stage) => !attemptedSet.has(getReviewStageId(stage)))
                  ?? activeStages.find((stage) => !clearedSet.has(stage.stage));
                if (!nextObj) return null;
                return (
                  <Pressable
                    style={[styles.quickJumpBtn, { backgroundColor: activeCourseObj.accent }]}
                    onPress={() => handleOpenStage(nextObj)}
                  >
                    <Text style={styles.quickJumpText}>Stage {getStageDisplayNumber(nextObj)} へ ▶</Text>
                  </Pressable>
                );
              })()}
            </View>
          </View>

          {/* 2. 章フィルター（クリーン・ピルバー） */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chapterBarContent}
        style={styles.chapterBar}
      >
        <Pressable
          style={[
            styles.chapterChip,
              selectedChapter === 'ALL' && styles.chapterChipActive,
          ]}
          onPress={() => setSelectedChapter('ALL')}
        >
          <Text
            style={[
              styles.chapterChipText,
              selectedChapter === 'ALL' && styles.chapterChipTextActive,
            ]}
          >
            ALL ({activeStages.length})
          </Text>
        </Pressable>

        {chaptersSummary.map((c) => {
          const active = selectedChapter === c.chapter;
          return (
            <Pressable
              key={c.chapter}
              style={[
                styles.chapterChip,
                  active && styles.chapterChipActive,
                !c.unlocked && !active && styles.chapterChipLocked,
              ]}
              onPress={() => setSelectedChapter(c.chapter)}
            >
              <Text
                style={[
                  styles.chapterChipText,
                  active && styles.chapterChipTextActive,
                ]}
              >
                {c.unlocked ? '' : '🔒 '}第{c.chapter}章 ({c.cleared}/{c.total})
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 3. エリア別ステージマップ */}
      <View style={styles.mapContainer}>
        {groupedChapters.map(({ chapter, theme, stages }) => {
          const chapCleared = stages.filter((s) => clearedSet.has(s.stage)).length;
          const chapRatio = Math.round((chapCleared / stages.length) * 100);
          const cleanTitlePrefix = `第${chapter}章-`;
          const chapterTopics = Array.from(new Set(
            stages
              .map((stage) =>
                stage.title
                  .replace(new RegExp(`^第${chapter}章-\\d+[：:]\\s*`), '')
                  .replace(/\s*\(\d+\)$/, '')
                  .trim()
              )
              .filter(Boolean)
          ));
          const chapterTitle = `${chapterTopics.slice(0, 2).join('・')}${chapterTopics.length > 2 ? ' ほか' : ''}`;

          return (
            <View key={chapter} style={styles.chapterBlock}>
              {/* フルカラー・エリアバナー（二重枠なし） */}
              <View style={[styles.areaBanner, { backgroundColor: theme.accent }]}>
                <View style={styles.areaBannerTop}>
                  <View style={styles.areaTitleGroup}>
                    <View style={styles.areaCodePill}>
                      <Text style={[styles.areaCodeText, { color: theme.accentDark }]}>
                        第{chapter}章
                      </Text>
                    </View>
                    <Text style={styles.areaTitle} numberOfLines={2}>
                      {chapterTitle}
                    </Text>
                  </View>
                  <Text style={styles.areaClearBadge}>
                    {chapCleared} / {stages.length} 完了
                  </Text>
                </View>

                <View style={styles.areaProgressTrack}>
                  <View
                    style={[
                      styles.areaProgressFill,
                      { width: `${Math.max(3, chapRatio)}%` },
                    ]}
                  />
                </View>
              </View>

              {/* 一体型ステージカードリスト（省略なし＆3状態明確化） */}
              <View style={styles.stageList}>
                {stages.map((item, idx) => {
                  const isCleared = clearedSet.has(item.stage);
                  const stageReviewId = getReviewStageId(item);
                  const isAttempted = attemptedSet.has(stageReviewId);
                  const isAttemptedUncleared = isAttempted && !isCleared;
                  const isWrong = wrongStageIds.includes(stageReviewId) && !isCleared;
                  const isCurrent = item.stage === currentUnlockedStage;
                  const isLocked = !isCleared && !isAttemptedUncleared && !isCurrent;
                  const displayTitle = item.title.startsWith(cleanTitlePrefix)
                    ? item.title.slice(cleanTitlePrefix.length)
                    : item.title;

                  return (
                    <View key={item.stage} style={styles.stageNodeWrapper}>
                      {idx > 0 && (
                        <View
                          style={[
                            styles.connectorLine,
                            (isCleared || isCurrent) && { backgroundColor: theme.accent },
                          ]}
                        />
                      )}

                      <Pressable
                        disabled={isLocked}
                        onPress={() => {
                          if (!isLocked) handleOpenStage(item);
                        }}
                        style={({ pressed }) => [
                          styles.stageCard,
                          isCleared && styles.stageCardCleared,
                          isWrong && {
                            backgroundColor: isDaytime ? '#FFF7ED' : 'rgba(249, 115, 22, 0.12)',
                            borderColor: isDaytime ? '#FDBA74' : '#F97316',
                          },
                          isCurrent && [
                            styles.stageCardCurrent,
                            {
                              backgroundColor: isDaytime
                                ? 'rgba(16, 185, 129, 0.12)'
                                : 'rgba(0, 255, 163, 0.14)',
                              borderColor: isDaytime ? '#10F5A0' : '#00FFA3',
                              borderWidth: 2,
                              shadowColor: '#00FFA3',
                              shadowOpacity: 0.45,
                              shadowRadius: 10,
                              shadowOffset: { width: 0, height: 0 },
                              elevation: 8,
                            },
                          ],
                          isLocked && styles.stageCardLocked,
                          pressed && !isLocked && { transform: [{ scale: 0.985 }] },
                        ]}
                      >
                        {/* 左：ステージ番号／ステータスバッジ */}
                        <View
                          style={[
                            styles.stageBadge,
                            isCleared && { backgroundColor: theme.accentSoft },
                            isWrong && {
                              backgroundColor: isDaytime ? '#FFEDD5' : 'rgba(249, 115, 22, 0.2)',
                              borderColor: isDaytime ? '#FDBA74' : '#F97316',
                            },
                            isCurrent && styles.stageBadgeCurrent,
                            isCurrent && {
                              backgroundColor: isDaytime
                                ? 'rgba(16, 185, 129, 0.2)'
                                : 'rgba(0, 255, 163, 0.22)',
                              borderColor: isDaytime ? '#10F5A0' : '#00FFA3',
                            },
                            isLocked && styles.stageBadgeLocked,
                          ]}
                        >
                          {isCleared ? (
                            <>
                              <Text style={[styles.stageBadgeCheck, { color: theme.accent }]}>
                                ✓
                              </Text>
                              <Text style={[styles.stageBadgeNumSmall, { color: theme.accentText }]}>
                                {getStageDisplayNumber(item)}
                              </Text>
                            </>
                          ) : isCurrent ? (
                            <>
                              <Text
                                style={[
                                  styles.stageBadgeNextLabel,
                                  { color: isDaytime ? '#047857' : '#A7F3D0' },
                                ]}
                              >
                                NEXT
                              </Text>
                              <Text style={[styles.stageBadgeNumCurrent, { color: '#041E16' }]}>
                                {getStageDisplayNumber(item)}
                              </Text>
                            </>
                          ) : isWrong ? (
                            <>
                              <Text style={{ color: isDaytime ? '#C2410C' : '#FDBA74', fontSize: 8, fontWeight: '900' }}>
                                REVIEW
                              </Text>
                              <Text style={{ color: isDaytime ? '#9A3412' : '#FFEDD5', fontSize: 13, fontWeight: '900' }}>
                                {getStageDisplayNumber(item)}
                              </Text>
                            </>
                          ) : isAttemptedUncleared ? (
                            <>
                              <Text style={{ color: isDaytime ? '#475569' : '#CBD5E1', fontSize: 8, fontWeight: '900' }}>
                                TRIED
                              </Text>
                              <Text style={{ color: isDaytime ? '#334155' : '#F1F5F9', fontSize: 13, fontWeight: '900' }}>
                                {getStageDisplayNumber(item)}
                              </Text>
                            </>
                          ) : (
                            <>
                              <Text style={styles.stageBadgeLockIcon}>🔒</Text>
                              <Text style={styles.stageBadgeNumLocked}>{getStageDisplayNumber(item)}</Text>
                            </>
                          )}
                        </View>

                        {/* 中央：問題トピック＆出典（省略なし2行） */}
                        <View style={styles.stageBody}>
                          <View style={styles.stageMetaRow}>
                            <Text
                              style={[
                                styles.stageDiffText,
                                isCurrent && { color: isDaytime ? '#047857' : '#6EE7B7' },
                                isCleared && { color: theme.accentText },
                                isWrong && { color: isDaytime ? '#C2410C' : '#FDBA74' },
                              ]}
                            >
                              {item.difficulty}
                            </Text>
                            {isWrong && (
                              <Text style={{ color: isDaytime ? '#C2410C' : '#FDBA74', fontSize: 10, fontWeight: '800' }}>
                                要復習・誤答済み
                              </Text>
                            )}
                          </View>

                          <Text
                            numberOfLines={2}
                            style={[
                              styles.stageTitleText,
                              isCurrent && styles.stageTitleCurrent,
                              isWrong && { color: isDaytime ? '#9A3412' : '#FFEDD5' },
                              isLocked && styles.stageTitleLocked,
                            ]}
                          >
                            {displayTitle}
                          </Text>

                          <Text
                            numberOfLines={1}
                            style={[
                              styles.stageUnivText,
                              isCurrent && { color: isDaytime ? '#047857' : '#A7F3D0' },
                              isWrong && { color: isDaytime ? '#C2410C' : '#FDBA74' },
                            ]}
                          >
                            {getStageUniversityLabel(item.universityTag)}
                          </Text>
                        </View>

                        {/* 右：アクション表示 */}
                        <View style={styles.stageAction}>
                          {isCurrent ? (
                            <View
                              style={[
                                styles.playPill,
                                { backgroundColor: isDaytime ? '#10F5A0' : '#00FFA3' },
                              ]}
                            >
                              <Text style={[styles.playPillText, { color: '#041E16' }]}>
                                挑戦 ▶
                              </Text>
                            </View>
                          ) : isCleared ? (
                            <Text style={[styles.reviewText, { color: theme.accent }]}>
                              復習 ›
                            </Text>
                          ) : isWrong ? (
                            <Text style={{ color: isDaytime ? '#C2410C' : '#FDBA74', fontSize: 11, fontWeight: '800' }}>
                              要復習 ›
                            </Text>
                          ) : isAttemptedUncleared ? (
                            <Text style={{ color: isDaytime ? '#475569' : '#CBD5E1', fontSize: 11, fontWeight: '800' }}>
                              もう一度 ›
                            </Text>
                          ) : (
                            <Text style={styles.lockedArrow}>—</Text>
                          )}
                        </View>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>

      {/* 4. 問題解答モーダル */}
        </ScrollView>
      )}
      
    
      {/* 問題挑戦モーダル */}
      <Modal
        visible={!!activeStage || reviewComplete}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseQuestion}
      >
        <View style={styles.modalBackdrop}>
          {reviewComplete ? (
            <View style={[styles.modalCard, styles.reviewCompleteCard, isDaytime && { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0' }]}>
              <Text style={[styles.reviewCompleteEyebrow, isDaytime && { color: '#B45309' }]}>
                REVIEW SESSION
              </Text>
              <Text style={[styles.reviewCompleteTitle, isDaytime && { color: '#0F172A' }]}>
                復習セッション完了
              </Text>
              <Text style={[styles.reviewCompleteCount, isDaytime && { color: '#047857' }]}>
                克服数：{reviewCorrectCount}問
              </Text>
              <Text style={[styles.reviewCompleteText, isDaytime && { color: '#475569' }]}>
                1発で正解した問題は復習リストから解除しました。
              </Text>
              <Pressable
                accessibilityRole="button"
                style={styles.reviewCompleteButton}
                onPress={handleCloseQuestion}
              >
                <Text style={[styles.reviewCompleteButtonText, { color: '#1F2937' }]}>
                  コース選択へ戻る
                </Text>
              </Pressable>
            </View>
          ) : activeStage ? (
            <View style={[styles.modalCard, isDaytime && { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0' }]}>
              <View style={styles.modalHeader}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={[styles.modalTag, isDaytime && { color: '#059669' }]}>
                    STAGE {getStageDisplayNumber(activeStage)} ・ {activeStage.field}
                  </Text>
                  <Text style={[styles.modalTitle, isDaytime && { color: '#0F172A' }]}>
                    {activeStage.title}
                  </Text>
                </View>
                <Pressable
                  style={[styles.closeCircle, isDaytime && { backgroundColor: '#F1F5F9', borderColor: '#CBD5E1' }]}
                  onPress={handleCloseQuestion}
                >
                  <Text style={[styles.closeCircleText, isDaytime && { color: '#334155' }]}>✕</Text>
                </Pressable>
              </View>

              {reviewMode && (
                <View style={[styles.reviewProgressRow, isDaytime && { backgroundColor: '#FFF7ED', borderColor: '#FDBA74' }]}>
                  <Text style={[styles.reviewProgressText, isDaytime && { color: '#9A3412' }]}>
                    復習 {reviewIndex + 1} / {reviewQueue.length} 問目
                  </Text>
                  <Text style={[styles.reviewCourseBadge, isDaytime && { color: '#9A3412', backgroundColor: '#FFEDD5', borderColor: '#FDBA74' }]}>
                    {activeStage.difficulty} Stage {getStageDisplayNumber(activeStage)}
                  </Text>
                </View>
              )}

              <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
                <View style={[styles.questionBox, isDaytime && { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }]}>
                  <Text style={[styles.questionMeta, isDaytime && { color: '#64748B' }]}>
                    {[getStageCitationHeader(activeStage.universityTag), `${activeStage.difficulty}コース`]
                      .filter(Boolean)
                      .join(' ・ ')}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: activeStagePinned, disabled: reviewStorageStatus === 'loading' }}
                    disabled={reviewStorageStatus === 'loading'}
                    style={({ pressed }) => [
                      styles.reviewPinButton,
                      activeStagePinned && styles.reviewPinButtonActive,
                      isDaytime && {
                        backgroundColor: activeStagePinned ? '#FFF7ED' : '#FFFFFF',
                        borderColor: activeStagePinned ? '#F59E0B' : '#CBD5E1',
                      },
                      reviewStorageStatus === 'loading' && { opacity: 0.55 },
                      pressed && { opacity: 0.8 },
                    ]}
                    onPress={() => toggleReviewPin(activeStage)}
                  >
                    <Text style={[styles.reviewPinText, isDaytime && { color: activeStagePinned ? '#9A3412' : '#475569' }]}>
                      {reviewStorageStatus === 'loading'
                        ? '復習リストを読み込み中…'
                        : activeStagePinned
                          ? '★ 要復習リストから解除'
                          : '☆ 要復習にピン留め'}
                    </Text>
                  </Pressable>
                  {reviewStorageError && (
                    <Text style={styles.reviewStorageErrorText}>{reviewStorageError}</Text>
                  )}
                  {renderReadableMathBlock(activeStage.question, isDaytime)}
                </View>

                {!!activeStage.hint && (
                  <View style={{ marginBottom: 14 }}>
                    <Pressable
                      style={[styles.hintToggle, isDaytime && { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}
                      onPress={() => setShowHint((prev) => !prev)}
                    >
                      <Text style={[styles.hintToggleText, isDaytime && { color: '#B45309' }]}>
                        {showHint ? '💡 ヒントを隠す ▲' : '💡 解法のヒントを見る ▼'}
                      </Text>
                    </Pressable>
                    {showHint && (
                      <View style={[styles.hintBox, isDaytime && { backgroundColor: '#FFFBEB', borderColor: '#FCD34D' }]}>
                        {renderReadableMathBlock(activeStage.hint, isDaytime)}
                      </View>
                    )}
                  </View>
                )}

                <View style={styles.choicesWrap}>
                  {activeStage.choices.map((choice: string, idx: number) => {
                    const isSelected = selectedChoice === idx;
                    const isCorrect = idx === activeStage.correctIndex;
                    const answered = selectedChoice !== null;

                    let backgroundColor = 'transparent';
                    let answerBorderColor = 'transparent';
                    if (answered) {
                      if (isCorrect) {
                        backgroundColor = isDaytime ? '#ECFDF5' : 'rgba(16, 185, 129, 0.22)';
                        answerBorderColor = '#10B981';
                      } else if (isSelected) {
                        backgroundColor = isDaytime ? '#FEF2F2' : 'rgba(239, 68, 68, 0.22)';
                        answerBorderColor = '#EF4444';
                      }
                    }

                    return (
                      <Pressable
                        key={idx}
                        disabled={reviewStorageStatus === 'loading'}
                        style={({ pressed }) => [
                          styles.choiceBtn,
                          {
                            backgroundColor,
                            borderColor: answerBorderColor,
                            flexDirection: 'row',
                            alignItems: 'center',
                            paddingVertical: 12,
                            paddingHorizontal: 8,
                            borderRadius: 14,
                            borderWidth: answered && (isCorrect || isSelected) ? 1.5 : 0,
                            gap: 12,
                          },
                          reviewStorageStatus === 'loading' && { opacity: 0.55 },
                          pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
                        ]}
                        onPress={() => handleSelectChoice(idx)}
                      >
                        <View
                          style={[
                            styles.choiceBadge,
                            {
                              width: 30,
                              height: 30,
                              borderRadius: 15,
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: '#ECFDF5',
                              borderWidth: 1,
                              borderColor: '#A7F3D0',
                            },
                            isCorrect && answered && { backgroundColor: '#10B981', borderColor: '#10B981' },
                            isSelected && !isCorrect && answered && { backgroundColor: '#EF4444', borderColor: '#EF4444' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.choiceBadgeText,
                              {
                                fontSize: 13,
                                fontWeight: '800',
                                color: '#047857',
                              },
                              ((isCorrect || isSelected) && answered) && { color: '#FFFFFF' },
                            ]}
                          >
                            {String.fromCharCode(65 + idx)}
                          </Text>
                        </View>
                        <View style={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>
                          {renderChoiceMath(choice, isDaytime)}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                {selectedChoice !== null && (
                  <View
                    style={[
                      styles.resultBox,
                      selectedChoice === activeStage.correctIndex
                        ? (isDaytime ? { backgroundColor: '#ECFDF5', borderColor: '#10B981' } : { backgroundColor: 'rgba(16, 185, 129, 0.12)', borderColor: '#10B981' })
                        : (isDaytime ? { backgroundColor: '#FEF2F2', borderColor: '#EF4444' } : { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: '#EF4444' }),
                    ]}
                  >
                    <Text
                      style={[
                        styles.resultHeadline,
                        {
                          color: selectedChoice === activeStage.correctIndex
                            ? (isDaytime ? '#059669' : '#6EE7B7')
                            : (isDaytime ? '#DC2626' : '#FCA5A5'),
                        },
                      ]}
                    >
                      {reviewMasteredCurrentStage
                        ? '⭐ 克服完了！復習リストから解除しました'
                        : selectedChoice === activeStage.correctIndex
                          ? reviewMode && (reviewHadMistake || activeStagePinned)
                            ? '🎉 正解です！この問題は要復習リストに残ります'
                            : '🎉 CLEAR! 正解です！'
                          : reviewMode
                            ? '❌ 不正解 — 要復習リストに残ります。解説を確認しよう'
                            : '❌ 不正解 — 解説を確認しよう'}
                    </Text>
                    {renderReadableMathBlock(activeStage.explanation, isDaytime)}

                    <View style={styles.resultActions}>
                      {selectedChoice !== activeStage.correctIndex && (
                        <Pressable
                          style={[styles.retryBtn, isDaytime && { backgroundColor: '#FFFFFF', borderColor: '#CBD5E1' }]}
                          onPress={() => setSelectedChoice(null)}
                        >
                          <Text style={[styles.retryBtnText, isDaytime && { color: '#334155' }]}>もう一度解く</Text>
                        </Pressable>
                      )}
                      <Pressable
                        style={[styles.nextStageBtn, { backgroundColor: activeStageCourseObj.accent }]}
                        onPress={handleNextStage}
                      >
                        <Text style={styles.nextStageBtnText}>
                          {reviewMode
                            ? reviewIndex + 1 < reviewQueue.length
                              ? '次の復習問題へ ▶'
                              : '復習結果を見る ▶'
                            : '次のステージへ ▶'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
};

const styles = createAutoDarkStyleSheet(StyleSheet.create({
  rootContainer: {
    flex: 1,
    minHeight: 0,
  },
  root: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#F8FAFC',
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    padding: 18,
    marginHorizontal: 14,
    marginTop: 6,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: 1,
    marginBottom: 4,
  },
  progressSection: {
    marginBottom: 14,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  progressNumbers: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  progressCurrent: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
  },
  progressTrack: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  routeBadge: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  routeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  quickJumpBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 10,
  },
  quickJumpText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  chapterBar: {
    marginBottom: 12,
  },
  chapterBarContent: {
    paddingHorizontal: 14,
    gap: 8,
  },
  chapterChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  chapterChipActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  chapterChipLocked: {
    opacity: 0.65,
  },
  chapterChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },
  chapterChipTextActive: {
    color: '#047857',
    fontWeight: '900',
  },
  mapContainer: {
    paddingHorizontal: 14,
    paddingBottom: 32,
  },
  chapterBlock: {
    marginBottom: 22,
  },
  areaBanner: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  areaBannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  areaTitleGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 8,
  },
  areaCodePill: {
    flexShrink: 0,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  areaTitle: {
    flex: 1,
    minWidth: 0,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 18,
  },
  areaCodeText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  areaClearBadge: {
    flexShrink: 0,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    backgroundColor: 'rgba(15,23,42,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  areaProgressTrack: {
    height: 6,
    backgroundColor: 'rgba(15,23,42,0.28)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  areaProgressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
  },
  stageList: {
    paddingLeft: 4,
  },
  stageNodeWrapper: {
    alignItems: 'stretch',
  },
  connectorLine: {
    width: 3,
    height: 12,
    backgroundColor: '#CBD5E1',
    marginLeft: 32,
    borderRadius: 2,
  },
  stageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  stageCardCleared: {
    backgroundColor: '#FFFFFF',
    borderColor: '#A7F3D0',
  },
  stageCardCurrent: {
    borderWidth: 2,
  },
  stageCardLocked: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    opacity: 0.78,
  },
  stageBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageBadgeCurrent: {
    borderWidth: 1,
  },
  stageBadgeLocked: {
    backgroundColor: '#F1F5F9',
  },
  stageBadgeCheck: {
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 15,
  },
  stageBadgeNumSmall: {
    fontSize: 12,
    fontWeight: '900',
  },
  stageBadgeNextLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#059669',
    letterSpacing: 0.4,
  },
  stageBadgeNumCurrent: {
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 17,
  },
  stageBadgeLockIcon: {
    fontSize: 13,
  },
  stageBadgeNumLocked: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
  },
  stageBody: {
    flex: 1,
  },
  stageMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  stageDiffText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#059669',
    letterSpacing: 0.4,
  },
  stageTitleText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 3,
  },
  stageTitleCurrent: {
    color: '#0F172A',
    fontWeight: '900',
  },
  stageTitleLocked: {
    color: '#64748B',
  },
  stageUnivText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  stageAction: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  playPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  playPillText: {
    fontSize: 12,
    fontWeight: '900',
  },
  reviewText: {
    fontSize: 12,
    fontWeight: '800',
  },
  lockedArrow: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    maxHeight: '88%',
    overflow: 'hidden',
  },
  reviewCompleteCard: {
    padding: 26,
    alignItems: 'center',
  },
  reviewCompleteEyebrow: {
    color: '#FBBF24',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  reviewCompleteTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  reviewCompleteCount: {
    color: '#6EE7B7',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 16,
  },
  reviewCompleteText: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
  },
  reviewCompleteButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    backgroundColor: '#F59E0B',
    borderRadius: 12,
    marginTop: 22,
    paddingVertical: 13,
  },
  reviewCompleteButtonText: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '900',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  reviewProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginHorizontal: 18,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#2A2118',
    borderColor: '#9A5B24',
    borderWidth: 1,
    borderRadius: 12,
  },
  reviewProgressText: {
    color: '#FDBA74',
    fontSize: 13,
    fontWeight: '900',
  },
  reviewCourseBadge: {
    overflow: 'hidden',
    backgroundColor: '#3B2A1D',
    borderColor: '#9A5B24',
    borderWidth: 1,
    borderRadius: 999,
    color: '#FED7AA',
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  modalTag: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
  },
  closeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeCircleText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#475569',
  },
  modalScroll: {
    padding: 18,
  },
  questionBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  reviewPinButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E293B',
    borderColor: '#475569',
    borderWidth: 1,
    borderRadius: 999,
    marginTop: 10,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  reviewPinButtonActive: {
    backgroundColor: '#3B2A1D',
    borderColor: '#F59E0B',
  },
  reviewPinText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '800',
  },
  reviewStorageErrorText: {
    color: '#FCA5A5',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 10,
  },
  questionMeta: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 8,
  },
  questionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 24,
  },
  hintToggle: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 12,
  },
  hintToggleText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B45309',
  },
  hintBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  hintBody: {
    fontSize: 13,
    fontWeight: '600',
    color: '#78350F',
    lineHeight: 20,
  },
  choicesWrap: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 2,
    marginBottom: 16,
  },
  choiceBtn: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 0,
    gap: 12,
  },
  choiceBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceBadgeText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#047857',
  },
  choiceText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 20,
  },
  resultBox: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  resultHeadline: {
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 8,
  },
  explanationText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1E293B',
    lineHeight: 21,
  },
  resultActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  retryBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  retryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#334155',
  },
  nextStageBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  nextStageBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  refLinkBtn: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 8,
  },
  refLinkText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563EB',
  },
}));

const diffStyles = createAutoDarkStyleSheet(StyleSheet.create({
  hubContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  hubContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
  },
  cardsStack: {
    gap: 14,
  },
  reviewBanner: {
    marginHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 8,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  reviewBannerActive: {
    borderWidth: 2,
  },
  reviewBannerTitle: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '900',
  },
  reviewBannerText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  reviewStartButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#F59E0B',
    borderRadius: 999,
    marginTop: 3,
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  reviewStartText: {
    color: '#1F2937',
    fontSize: 12,
    fontWeight: '900',
  },
  reviewErrorText: {
    color: '#FCA5A5',
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 16,
  },
  reviewWarningText: {
    color: '#FCD34D',
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 16,
  },
  courseCard: {
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.8,
    paddingHorizontal: 18,
    paddingVertical: 15,
    minHeight: 138,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitleBlock: {
    flex: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  courseTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  rankTagPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  rankTagText: {
    fontSize: 10,
    fontWeight: '800',
  },
  courseLevelText: {
    fontSize: 15,
    fontWeight: '900',
    marginTop: 2,
  },
  cardMiddleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 6,
  },
  courseSub: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
    lineHeight: 16,
  },
  enterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.2,
    flexShrink: 0,
  },
  enterArrow: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  cardBottomArea: {
    marginTop: 12,
  },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  countText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#475569',
  },
  countCurrent: {
    fontSize: 19,
    fontWeight: '900',
    color: '#0F172A',
  },
  barTrack: {
    height: 11,
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  backBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 6,
  },
  backBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  lockOverlayContainer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 20,
    overflow: 'hidden',
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockBgDark: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
  },
  lockCenterContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    zIndex: 20,
    gap: 10,
  },
  ultimateLockedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.96)',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 9,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 6,
  },
  ultimateLockedIcon: {
    fontSize: 14,
  },
  ultimateLockedText: {
    color: '#F59E0B',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  conditionPill: {
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    maxWidth: 340,
    alignItems: 'center',
  },
  conditionPillText: {
    color: '#E2E8F0',
    fontSize: 9.5,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0,
  },
  activeDiffBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  activeDiffBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
}));

export default MathPastExamSection;
