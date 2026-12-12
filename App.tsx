import { SyncAccountCard } from './src/components/SyncAccountCard';
import { installAutoCloudSync } from './src/lib/cloudSync';
import { syncRemoteExperiences } from './src/utils/remoteExperiencesSync';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';

import zenpenArticles from './src/data/zenpenArticles.json';
import noteArticles from './src/data/noteArticles.json';
import onlineHennyuArticles from './src/data/onlineHennyuArticles.json';
import otherArticles from './src/data/otherArticles.json';
import referenceBooks from './src/data/referenceBooks.json';
import toeicVideos from './src/data/toeicVideos.json';
import { MATH_YOUTUBE_CHANNELS, type MathYouTubeChannel } from './src/data/mathVideos';
import { KOSEN_TRANSFER_CATALOG } from './src/data/kosenTransferCatalog';

import { DAILY_MOTIVATIONAL_QUOTES } from './src/data/dailyMotivationalQuotes';
import { deduplicateExperiences } from './src/data/experienceUtils';
import { computeBookRankings } from './src/data/hennyuPlanner';
import LibraryCatalogSection from './src/components/LibraryCatalogSection';
import ExamCalendarHub from './src/components/ExamCalendarHub';
import HomeInspirationSection from './src/components/HomeInspirationSection';
import AdmissionJudgePanel from './src/components/AdmissionJudgePanel';
import ApplicationTodoChecklist from './src/components/ApplicationTodoChecklist';
import MathPastExamSection from './src/components/MathPastExamSection';
import { InterviewPrepSection, EssayPrepSection } from './src/components/ExamPrepSections';
import { getProgramsForUniversity } from './src/data/kosenTransferCatalog';
import { bookCovers } from './src/data/bookCovers';
import ExamSchedulePlanner, {
  EXAM_SCHEDULE_STORAGE_KEY,
  formatExamDate,
  getDaysUntil,
  getExamScheduleEntry,
  getExamScheduleKey,
  parseExamDate,
  type ExamScheduleMap,
} from './src/components/ExamSchedulePlanner';
import { useEffect, useMemo, useState } from 'react';
import { createAutoDarkStyleSheet } from './src/hooks/createAutoDarkStyleSheet';
import { useAutoTimeTheme } from './src/hooks/useAutoTimeTheme';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Pressable,
  Platform,
  Linking,
  Alert,
  Dimensions,
  FlatList,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Paths } from 'expo-file-system';
const roundTo5 = (n: number) => Math.round(n / 5) * 5;

const roundToeic5 = (n: number | null | undefined): number => (n == null ? 0 : Math.round(n / 5) * 5);
const isValidToeicScore = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 10 &&
  value <= 990 &&
  value % 5 === 0;

const UNIVERSITY_START_YEAR: Record<string, number> = {
  '一橋大学': 2026,
  '慶應義塾大学': 2027,
};

const getUniversityPriorToeic = (univName: string): number => {
  if (/東京大学|京都大学|一橋大学|東京工業大学|東京科学大学/.test(univName)) return 830;
  if (/大阪大学|東北大学|名古屋大学|九州大学|北海道大学|神戸大学/.test(univName)) return 775;
  if (/筑波大学|千葉大学|横浜国立大学|東京農工大学|電気通信大学|東京都立大学|大阪公立大学|広島大学|岡山大学|金沢大学/.test(univName)) return 745;
  return 680;
};

const sanitizeAndAnalyzeToeic = (univName: string, records: any[]) => {
  const currentYear = 2026;
  const minValidYear = UNIVERSITY_START_YEAR[univName] || 2018;

  // 1. 有効年度（制度開始年〜現在）かつ専用TOEIC項目の有効スコアのみ抽出
  const validRecords = (records || []).filter((r) => {
    const yr = Number(r?.year);
    const sc = r?.toeic ?? r?.toeicScore;
    if (!Number.isFinite(yr) || yr < minValidYear || yr > currentYear) return false;
    if (!isValidToeicScore(sc)) return false;
    return true;
  });

  // 2. 直近3年（2024〜2026）は必ず validRecords の部分集合として算出
  const recentRecords = validRecords.filter((r) => Number(r.year) >= currentYear - 2);
  const targetPool = recentRecords.length > 0 ? recentRecords : validRecords;
  const rawScores = targetPool.map((r) => r.toeic ?? r.toeicScore);

  const prior = getUniversityPriorToeic(univName);
  const n = rawScores.length;

  // 3. サンプル数が少ない場合（n < 5）は大学群基準スコア（prior）と加重平均して外れ値バイアスを抑制
  const weight = n / (n + 3);
  const rawAvg = n > 0 ? rawScores.reduce((a, b) => a + b, 0) / n : prior;
  const strictAvg = roundToeic5(n > 0 ? rawAvg * weight + prior * (1 - weight) : prior);
  const strictLow = roundToeic5(Math.max(450, strictAvg - (n >= 5 ? 30 : 25)));
  const strictHigh = roundToeic5(Math.min(990, strictAvg + (n >= 5 ? 30 : 35)));

  const reliability =
    n >= 10
      ? '信頼度：高'
      : n >= 3
      ? '信頼度：中'
      : univName === '一橋大学'
      ? '信頼度：低（2026年新設枠・データ少）'
      : '信頼度：低（サンプル少・大学群基準で補正）';

  return {
    totalCount: validRecords.length,
    recentCount: recentRecords.length,
    average: strictAvg,
    minTarget: strictLow,
    maxTarget: strictHigh,
    highest: n > 0 ? Math.max(...rawScores) : null,
    lowest: n > 0 ? Math.min(...rawScores) : null,
    reliability,
  };
};


const ToeicJudgementLineBar = ({
  currentScore,
  targetLow,
  avgScore,
  safeScore,
}: {
  currentScore: number;
  targetLow: number;
  avgScore: number;
  safeScore: number;
}) => {
  const isDark = useAutoTimeTheme();
  const cLine = roundToeic5(targetLow);
  const bLine = roundToeic5(avgScore);
  const aLine = roundToeic5(safeScore);
  const dLine = Math.max(400, roundToeic5(cLine - 45));
  const minAxis = Math.max(350, dLine - 60);
  const maxAxis = Math.min(990, aLine + 45);
  const span = Math.max(100, maxAxis - minAxis);

  const toPct = (v: number) =>
    Math.max(0, Math.min(100, ((v - minAxis) / span) * 100));

  const dPct = toPct(dLine);
  const cPct = toPct(cLine);
  const bPct = toPct(bLine);
  const aPct = toPct(aLine);
  const curPct = toPct(currentScore);

  const rank =
    currentScore >= aLine
      ? { label: 'A判定', color: '#059669', bg: '#ECFDF5' }
      : currentScore >= bLine
      ? { label: 'B判定', color: '#0284C7', bg: '#F0F9FF' }
      : currentScore >= cLine
      ? { label: 'C判定', color: '#D97706', bg: '#FFFBEB' }
      : currentScore >= dLine
      ? { label: 'D判定', color: '#EA580C', bg: '#FFF7ED' }
      : { label: 'E判定', color: '#DC2626', bg: '#FEF2F2' };

  return (
    <View style={{ marginTop: 8, marginBottom: 6 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 4,
        }}
      >
        <Text style={{ fontSize: 11, fontWeight: '700', color: isDark ? '#E2E8F0' : '#475569' }}>
          A〜E判定ライン（TOEIC単体目安）
        </Text>
        <View
          style={{
            backgroundColor: rank.bg,
            borderColor: rank.color,
            borderWidth: 1,
            paddingHorizontal: 7,
            paddingVertical: 1.5,
            borderRadius: 999,
          }}
        >
          <Text style={{ fontSize: 10.5, fontWeight: '800', color: rank.color }}>
            現在 {currentScore}点 → {rank.label}圏
          </Text>
        </View>
      </View>

      {/* 上段：D / C / B / A の基準スコア */}
      <View style={{ position: 'relative', height: 15, marginBottom: 2 }}>
        <Text
          style={{
            position: 'absolute',
            left: `${Math.max(0, dPct - 6)}%`,
            fontSize: 9.5,
            fontWeight: '700',
            color: '#EA580C',
          }}
        >
          D:{dLine}
        </Text>
        <Text
          style={{
            position: 'absolute',
            left: `${Math.max(18, cPct - 6)}%`,
            fontSize: 9.5,
            fontWeight: '700',
            color: '#D97706',
          }}
        >
          C:{cLine}
        </Text>
        <Text
          style={{
            position: 'absolute',
            left: `${Math.max(38, bPct - 6)}%`,
            fontSize: 9.5,
            fontWeight: '700',
            color: '#0284C7',
          }}
        >
          B:{bLine}
        </Text>
        <Text
          style={{
            position: 'absolute',
            left: `${Math.min(82, Math.max(58, aPct - 6))}%`,
            fontSize: 9.5,
            fontWeight: '800',
            color: '#059669',
          }}
        >
          A:{aLine}
        </Text>
      </View>

      {/* 中段：E〜A 5段階カラーゾーンバー ＋ 区切り線 ＋ 現在位置マーカー */}
      <View
        style={{
          position: 'relative',
          height: 14,
          borderRadius: 7,
          overflow: 'hidden',
          flexDirection: 'row',
          backgroundColor: '#E2E8F0',
        }}
      >
        <View style={{ width: `${dPct}%`, backgroundColor: '#FECACA' }} />
        <View style={{ width: `${Math.max(0, cPct - dPct)}%`, backgroundColor: '#FED7AA' }} />
        <View style={{ width: `${Math.max(0, bPct - cPct)}%`, backgroundColor: '#FDE68A' }} />
        <View style={{ width: `${Math.max(0, aPct - bPct)}%`, backgroundColor: '#BAE6FD' }} />
        <View style={{ flex: 1, backgroundColor: '#A7F3D0' }} />

        {/* 各境界ライン（縦線） */}
        {[dPct, cPct, bPct, aPct].map((pct, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: `${pct}%`,
              top: 0,
              bottom: 0,
              width: 1.5,
              backgroundColor: '#FFFFFF',
            }}
          />
        ))}

        {/* 現在スコア位置インジケーター */}
        <View
          style={{
            position: 'absolute',
            left: `${Math.max(1, Math.min(97, curPct))}%`,
            top: 0,
            bottom: 0,
            width: 3,
            backgroundColor: '#0F172A',
          }}
        />
      </View>

      {/* 下段：ゾーンラベル（E / D / C / B / A） */}
      <View style={{ flexDirection: 'row', marginTop: 2 }}>
        <View style={{ width: `${dPct}%`, alignItems: 'center' }}>
          <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#DC2626' }}>E</Text>
        </View>
        <View style={{ width: `${Math.max(0, cPct - dPct)}%`, alignItems: 'center' }}>
          <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#EA580C' }}>D</Text>
        </View>
        <View style={{ width: `${Math.max(0, bPct - cPct)}%`, alignItems: 'center' }}>
          <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#D97706' }}>C</Text>
        </View>
        <View style={{ width: `${Math.max(0, aPct - bPct)}%`, alignItems: 'center' }}>
          <Text style={{ fontSize: 9.5, fontWeight: '800', color: isDark ? '#38BDF8' : '#0284C7' }}>B</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#059669' }}>A</Text>
        </View>
      </View>
    </View>
  );
};



type ArticleSource = 'ZENPEN' | 'note' | 'オンライン編入学院' | 'その他';
type SourceFilter = 'all' | ArticleSource;
type ArticleListMode = 'all' | 'favorites';
type AppTab = 'home' | 'library' | 'articles' | 'study' | 'mypage';
type LibrarySubject = (typeof referenceBooks)[number]['subject'];
type Article = {
  id: string;
  title: string;
  university: string;
  url: string;
  source: ArticleSource;
  toeicScore?: number | null;
  articleYear?: number | null;
  isRecent3Years?: boolean;
  content?: string;
};
type LibraryBook = (typeof referenceBooks)[number];
type ToeicVideo = {
  category: string;
  title: string;
  channel: string;
  tip: string;
  thumbnailUrl: string;
  youtubeUrl: string;
};
type TargetScoreAnalysis = {
  preference: number;
  university: string;
  articleCount: number;
  sampleCount: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
  minimumTarget: number;
  safetyTarget: number;
  estimate: boolean;
  comment: string;
};
type SavedGuidelinePdf = {
  id: string;
  university: string;
  faculty: string;
  url: string;
  localUri: string | null;
  savedAt: string;
};

const rawArticlesForApp: any[] = [
  ...zenpenArticles.map((article: any) => ({ ...article, source: (article.source === 'note' || String(article.url || article.articleUrl || '').includes('note.com') ? 'note' : 'ZENPEN') as ArticleSource })),
  ...noteArticles.map((article) => ({ ...article, source: 'note' as const })),
  ...otherArticles.map((article: any) => ({ ...article, source: (article.source || 'その他') as ArticleSource })),
  ...(onlineHennyuArticles as any[]).map((article) => ({
    ...article,
    source: 'オンライン編入学院' as const,
  })),
];

const baseArticles: Article[] = rawArticlesForApp.map((a: any) => ({
  ...a,
  id: String(a.id || Math.random()),
  title: String(a.title || ''),
  university: String(a.university || ''),
  url: String(a.url || a.articleUrl || ''),
  source: (() => {
    const u = String(a.url || a.articleUrl || '').toLowerCase();
    if (u.includes('note.com') || u.includes('note.mu')) return 'note';
    if (u.includes('zenpen-kosen.com') || u.includes('zenpen')) return 'ZENPEN';
    if (u.includes('hennyu-online.com')) return 'オンライン編入学院';
    if (['ZENPEN', 'note', 'オンライン編入学院', 'その他'].includes(a.source)) return a.source;
    return 'その他';
  })() as ArticleSource,
}));

const deduplicatedArticles: Article[] = deduplicateExperiences(baseArticles) as Article[];

const universityArticleCounts = deduplicatedArticles.reduce<Record<string, number>>((counts, article) => {
  const university = article.university.trim();
  if (university) {
    counts[university] = (counts[university] ?? 0) + 1;
  }
  return counts;
}, {});

const universityCandidates = Object.entries(universityArticleCounts)
  .map(([university, count]) => ({ university, count }))
  .sort((left, right) =>
    right.count - left.count || left.university.localeCompare(right.university, 'ja'),
  );

const sourceFilters: { value: SourceFilter; label: string }[] = [
  { value: 'all', label: 'すべて' },
  { value: 'ZENPEN', label: 'ZENPEN' },
  { value: 'note', label: 'note' },
  { value: 'オンライン編入学院', label: 'オンライン編入学院' },
  { value: 'その他', label: 'その他' },
];

const librarySubjects: ('すべて' | LibrarySubject)[] = [
  'すべて',
  '数学',
  '物理',
  '英語・TOEIC',
  '化学',
  '機械・四力',
  '情報・電気',
];

const libraryBooks: LibraryBook[] = referenceBooks;
const toeicVideoList: ToeicVideo[] = toeicVideos;
const SAVED_GUIDELINE_PDFS_KEY = '@saved_guideline_pdfs';
const TARGET_UNIVERSITIES_KEY = '@target_universities';
const TARGET_FACULTIES_STORAGE_KEY = 'HENNYU_TARGET_FACULTIES_V1';
const FAVORITE_ARTICLES_STORAGE_KEY = 'HENNYU_FAVORITE_ARTICLES_V1';
const MAX_TARGET_UNIVERSITIES = 5;
const commonFaculties = ['工学部', '基礎工学部', '理工学系', '情報学部', '理学部'];
const getTargetFacultyStorageKey = (index: number, university: string) =>
  `${index}::${university}`;
const getLocalDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const getDailyQuoteIndex = (dateKey: string) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  const dayOrdinal = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  const quoteCount = DAILY_MOTIVATIONAL_QUOTES.length;
  return quoteCount > 0 ? (dayOrdinal * 17 + 7) % quoteCount : 0;
};
const isExamScheduleMap = (value: unknown): value is ExamScheduleMap => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every((entry) => (
    typeof entry === 'object'
    && entry !== null
    && 'examDate' in entry
    && typeof entry.examDate === 'string'
    && (
      !('deadlineDate' in entry)
      || entry.deadlineDate === undefined
      || typeof entry.deadlineDate === 'string'
    )
  ));
};

const librarySubjectColors: Record<string, string> = {
  数学: '#2563EB',
  物理: '#7C3AED',
  '英語・TOEIC': '#0F766E',
  化学: '#059669',
  '機械・四力': '#C2410C',
  '情報・電気': '#1D4ED8',
};

const appTabs: { value: AppTab; label: string; icon: string }[] = [
  { value: 'home', label: 'ホーム', icon: '⌂' },
  { value: 'library', label: 'カレンダー', icon: '⧉' },
  { value: 'articles', label: '体験記', icon: 'document-text-outline' },
  { value: 'study', label: '試験対策', icon: '✎' },
  { value: 'mypage', label: 'マイページ', icon: '◉' },
];

function BottomTabBar({
  activeTab,
  onTabChange,
}: {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
}) {
  return (
    <View style={styles.bottomTabBar}>
      {appTabs.map((tab) => {
        const isSelected = activeTab === tab.value;

        return (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            key={tab.value}
            onPress={() => onTabChange(tab.value)}
            style={styles.bottomTab}
          >
            {tab.value === 'articles' ? (
              <Ionicons
                name={isSelected ? 'document-text' : 'document-text-outline'}
                size={18}
                color={isSelected ? '#0F766E' : '#64748B'}
                style={{ marginBottom: 2 }}
              />
            ) : (
              <Text style={[styles.bottomTabIcon, isSelected && styles.bottomTabSelected]}>
                {tab.icon}
              </Text>
            )}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.bottomTabLabel, isSelected && styles.bottomTabSelected]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function LibraryBookCard({
  book,
}: {
  book: LibraryBook;
  onSearch?: (keyword: string) => void;
}) {
  const rankInfo = BOOK_RANK_MAP[book.title];

  return (
    <View style={styles.libraryBookCard}>
      <View style={styles.libraryBookCover}>
        {bookCovers[book.title] ? (
          <Image
            accessibilityLabel={`${book.title}の表紙`}
            resizeMode="cover"
            source={bookCovers[book.title]}
            style={styles.libraryBookImage}
          />
        ) : (
          <View style={styles.libraryBookFallback}>
            <Text style={styles.libraryBookFallbackIcon}>📘</Text>
            <Text numberOfLines={3} style={styles.libraryBookFallbackTitle}>{book.title}</Text>
          </View>
        )}
      </View>
      <View style={styles.libraryBookDetails}>
        <View style={styles.libraryBookMeta}>
          <View style={styles.libraryBookBadges}>
            <View style={styles.librarySubjectBadge}>
              <Text style={styles.librarySubjectBadgeText}>{book.subject}</Text>
            </View>
            <Text style={styles.libraryBookLevel}>{book.level}</Text>
          </View>
          {rankInfo && (
            <View style={styles.libraryMentionBadge}>
              <Text style={styles.libraryMentionBadgeText}>
                体験記 {rankInfo.rank}位 ({rankInfo.count}件)
              </Text>
            </View>
          )}
        </View>
        <Text style={styles.libraryBookTitle}>{book.title}</Text>
        <Text style={styles.libraryBookRecommendation}>{book.desc}</Text>
        <Text style={styles.libraryAmazonDomain}>www.amazon.co.jp</Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => {
            Linking.openURL(
              `https://www.amazon.co.jp/s?k=${encodeURIComponent(book.title)}`,
            ).catch(() => {
              Alert.alert(
                'Amazonを開けませんでした',
                '時間をおいてもう一度お試しください。',
              );
            });
          }}
          style={styles.libraryAmazonButton}
        >
          <Text style={styles.libraryAmazonButtonText}>Amazon.co.jpで購入する</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const universityColorPalettes = [
  { bg: '#EFF6FF', border: '#BFDBFE', text: '#1D4ED8' },
  { bg: '#ECFDF5', border: '#A7F3D0', text: '#047857' },
  { bg: '#EEF2FF', border: '#C7D2FE', text: '#4338CA' },
  { bg: '#F0FDFA', border: '#99F6E4', text: '#0F766E' },
  { bg: '#FFF7ED', border: '#FED7AA', text: '#C2410C' },
  { bg: '#FFF1F2', border: '#FECDD3', text: '#BE123C' },
  { bg: '#FAF5FF', border: '#E9D5FF', text: '#7E22CE' },
  { bg: '#ECFEFF', border: '#A5F3FC', text: '#0E7490' },
] as const;

const darkUniversityColorPalettes = [
  { bg: '#17253B', border: '#3B82F6', text: '#BFDBFE' },
  { bg: '#162B28', border: '#34D399', text: '#A7F3D0' },
  { bg: '#231D38', border: '#818CF8', text: '#C7D2FE' },
  { bg: '#162B2D', border: '#2DD4BF', text: '#99F6E4' },
  { bg: '#2D2419', border: '#FB923C', text: '#FED7AA' },
  { bg: '#2E1A22', border: '#FB7185', text: '#FECDD3' },
  { bg: '#2B1D36', border: '#C084FC', text: '#E9D5FF' },
  { bg: '#172A33', border: '#22D3EE', text: '#A5F3FC' },
] as const;

const darkSourceBadgePalettes: Record<
  ArticleSource,
  { backgroundColor: string; borderColor: string; color: string }
> = {
  ZENPEN: { backgroundColor: '#18332F', borderColor: '#2D6A5F', color: '#A7F3D0' },
  note: { backgroundColor: '#2A2139', borderColor: '#6D4F91', color: '#D8B4FE' },
  オンライン編入学院: { backgroundColor: '#172B3D', borderColor: '#2E668B', color: '#7DD3FC' },
  その他: { backgroundColor: '#2A3038', borderColor: '#536171', color: '#CBD5E1' },
};

function getUniversityColor(university: string, isDarkTheme: boolean) {
  let hash = 0;

  for (let index = 0; index < university.length; index += 1) {
    hash = (hash * 31 + university.charCodeAt(index)) >>> 0;
  }

  const palettes = isDarkTheme ? darkUniversityColorPalettes : universityColorPalettes;
  return palettes[hash % palettes.length];
}

function getArticleYear(title: string): number {
  const match = title.match(/^(\d{4})年/);
  return match ? Number(match[1]) : 0;
}

function getToeicScore(article: Article): number | null {
  const articleYear = article.articleYear ?? getArticleYear(article.title);
  const isRecent = article.isRecent3Years !== false &&
    (article.isRecent3Years === true ||
      (typeof articleYear === 'number' &&
        Number.isFinite(articleYear) &&
        articleYear >= 2024));
  if (!isRecent) {
    return null;
  }

  return isValidToeicScore(article.toeicScore) ? article.toeicScore : null;
}

function getScoreSummary(articleList: Article[]) {
  const scores = articleList
    .map(getToeicScore)
    .filter((score): score is number => score !== null);

  return {
    count: scores.length,
    average: scores.length
      ? Math.round(scores.reduce((total, score) => total + score, 0) / scores.length)
      : 0,
    highest: scores.length ? Math.max(...scores) : 0,
    lowest: scores.length ? Math.min(...scores) : 0,
  };
}

const TOEIC_SCORE_BANDS = [
  { label: '〜599', accessibleRange: '10〜599', min: 10, max: 599 },
  { label: '600〜', accessibleRange: '600〜649', min: 600, max: 649 },
  { label: '650〜', accessibleRange: '650〜699', min: 650, max: 699 },
  { label: '700〜', accessibleRange: '700〜749', min: 700, max: 749 },
  { label: '750〜', accessibleRange: '750〜799', min: 750, max: 799 },
  { label: '800〜', accessibleRange: '800〜849', min: 800, max: 849 },
  { label: '850〜', accessibleRange: '850〜899', min: 850, max: 899 },
  { label: '900〜', accessibleRange: '900〜990', min: 900, max: 990 },
];

function ToeicScoreDistributionCard({
  articles: articleList,
  currentScore,
}: {
  articles: Article[];
  currentScore: number;
}) {
  const isDark = useAutoTimeTheme();
  const distribution = useMemo(() => {
    const scores = articleList
      .map(getToeicScore)
      .filter((score): score is number => score !== null);
    const counts = TOEIC_SCORE_BANDS.map(({ min, max }) => (
      scores.filter((score) => score >= min && score <= max).length
    ));

    return {
      scores,
      counts,
      average: scores.length
        ? Math.round(scores.reduce((total, score) => total + score, 0) / scores.length)
        : null,
      maxCount: Math.max(1, ...counts),
    };
  }, [articleList]);
  const hasValidCurrentScore = isValidToeicScore(currentScore);
  const currentBandIndex = hasValidCurrentScore
    ? TOEIC_SCORE_BANDS.findIndex(({ min, max }) => currentScore >= min && currentScore <= max)
    : -1;

  return (
    <View style={styles.toeicDistributionCard}>
      <Text style={styles.toeicDistributionTitle}>合格者体験記 TOEIC スコア分布</Text>
      <Text style={styles.toeicDistributionSubtitle}>直近3年の有効スコアを点数帯ごとに集計</Text>
      <View style={styles.toeicDistributionStats}>
        <Text style={styles.toeicDistributionStat}>
          有効データ{' '}
          <Text style={[styles.toeicDistributionStatValue, { color: isDark ? '#5EEAD4' : '#0F766E' }]}>
            {distribution.scores.length}
          </Text>
          件
        </Text>
        <Text style={styles.toeicDistributionStat}>
          平均{' '}
          <Text style={[styles.toeicDistributionStatValue, { color: isDark ? '#5EEAD4' : '#0F766E' }]}>
            {distribution.average === null ? '—' : `${distribution.average}点`}
          </Text>
        </Text>
        {hasValidCurrentScore && (
          <Text style={styles.toeicDistributionStat}>
            現在 {currentScore}点
          </Text>
        )}
      </View>
      <View
        accessibilityLabel="TOEICスコア帯ごとの人数"
        style={styles.toeicDistributionColumns}
      >
        {TOEIC_SCORE_BANDS.map((band, index) => {
          const count = distribution.counts[index];
          const isCurrentBand = index === currentBandIndex;
          const heightPercent = count > 0
            ? Math.max(8, (count / distribution.maxCount) * 88)
            : 0;
          return (
            <View
              accessibilityLabel={`${band.accessibleRange}点帯: ${count}人${isCurrentBand ? '、あなたの現在スコアの範囲' : ''}`}
              key={band.label}
              style={styles.toeicDistributionColumn}
            >
              <Text
                style={[
                  styles.toeicDistributionCount,
                  isCurrentBand && { color: isDark ? '#5EEAD4' : '#0F766E' },
                ]}
              >
                {count}人
              </Text>
              <View
                style={[
                  styles.toeicDistributionBarTrack,
                  { backgroundColor: isDark ? '#334155' : '#E9EFF1' },
                ]}
              >
                <View
                  style={[
                    styles.toeicDistributionBarFill,
                    {
                      height: `${heightPercent}%` as const,
                      backgroundColor: isCurrentBand
                        ? (isDark ? '#00FFA3' : '#10B981')
                        : (isDark ? '#64748B' : '#5B8E88'),
                    },
                  ]}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.toeicDistributionBandLabel,
                  isCurrentBand && { color: isDark ? '#5EEAD4' : '#0F766E' },
                ]}
              >
                {band.label}
              </Text>
              <Text
                style={[
                  styles.toeicDistributionCurrentTag,
                  { color: isCurrentBand ? (isDark ? '#5EEAD4' : '#0F766E') : 'transparent' },
                ]}
              >
                {isCurrentBand ? 'あなた' : ' '}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function getUniversityArticles(university: string): Article[] {
  const query = university.trim().toLocaleLowerCase();
  if (!query) {
    return [];
  }

  return deduplicatedArticles.filter((article) => (
    !article.title.includes('不合格') &&
    (
      article.university.toLocaleLowerCase().includes(query) ||
      article.title.toLocaleLowerCase().includes(query)
    )
  ));
}

function getEstimatedScoreRange(university: string) {
  if (
    /北海道大学|東北大学|東京大学|東京工業大学|東京科学大学|名古屋大学|京都大学|大阪大学|九州大学|一橋大学|旧帝|東工大/.test(university)
  ) {
    return {
      minimum: 750,
      safety: 850,
      comment: '難関大の目安として高めのスコア帯です。英語筆記試験の有無や配点も募集要項で確認しましょう。',
    };
  }
  if (
    /筑波大学|神戸大学|千葉大学|横浜国立大学|東京農工大学|電気通信大学|豊橋技術科学大学|長岡技術科学大学|農工大|電通大|技科大/.test(university)
  ) {
    return {
      minimum: 650,
      safety: 750,
      comment: '専門性の高い大学群の目安です。英語筆記試験併用型の場合は、筆記対策も並行しましょう。',
    };
  }

  return {
    minimum: 550,
    safety: 650,
    comment: '地方国立・技術科学大学などを想定した推定値です。英語筆記試験併用型か募集要項で確認しましょう。',
  };
}

function createTargetScoreAnalysis(
  university: string,
    preference: number,
  currentScore: number,
): TargetScoreAnalysis {
  const allMatching = getUniversityArticles(university);
  const minStartYear = UNIVERSITY_START_YEAR[university] || 2018;

  // 1. 制度開始年以降かつ、対策ガイド記事ではなく実際の受験体験記（合格・不合格）のみを抽出
  const validExperiences = allMatching.filter((a: any) => {
    const title = String(a?.title || '');
    if (/逆算プラン|勉強法まとめ|対策ロードマップ/.test(title)) return false;
    const yr = Number(a?.year ?? a?.examYear ?? (title.match(/(20\d{2})/)?.[1]));
    if (Number.isFinite(yr) && yr < minStartYear) return false;
    return true;
  });

  // 2. スコア集計は「合格体験記」かつ有効年度のみに厳格限定（不合格スコアや開始前データの混入防止）
  const passedExperiences = validExperiences.filter((a: any) => {
    const res = String(a?.result || a?.title || '');
    return !/不合格|落ち/.test(res);
  });

  const scores = getScoreSummary(passedExperiences);
  const isNewProgram = Boolean(UNIVERSITY_START_YEAR[university]);

  if (scores.count > 0) {
    // 3. サンプル数 < 5 の場合は大学群基準値と加重平均（ベイジアン保守補正）を行い1件の極端値バイアスを防止
    const prior = getUniversityPriorToeic(university);
    const weight = scores.count / (scores.count + 3);
    const calibratedAvg = roundToeic5(
      scores.count >= 5
        ? scores.average
        : scores.average * weight + prior * (1 - weight)
    );

    const spread = scores.count >= 5 ? 30 : 25;
    const minimumTarget = roundToeic5(Math.max(300, calibratedAvg - spread));
    const safetyTarget = roundToeic5(Math.min(990, calibratedAvg + spread));
    const pointsNeeded = Math.max(0, roundToeic5(safetyTarget - currentScore));

    const reliabilityTag =
      scores.count >= 10
        ? '【信頼度：高】'
        : scores.count >= 3
        ? '【信頼度：中】'
        : isNewProgram
        ? `【信頼度：低・${minStartYear}年新設枠】`
        : '【信頼度：低・参考値】';

    const comment = isNewProgram
      ? `${reliabilityTag} ${minStartYear}年新設枠のため有効合格データは${scores.count}件のみです。大学群基準（${prior}点）で保守補正しています。必ず最新募集要項を確認してください。`
      : scores.count < 3
      ? `${reliabilityTag} 有効合格スコア記載は${scores.count}件（体験記${validExperiences.length}件中）のみです。サンプルが少ないため大学群基準で補正しています。`
      : pointsNeeded > 0
      ? `${reliabilityTag} 合格者平均を参考に、まずは安全圏目安まであと ${pointsNeeded} 点を目標にしましょう。`
      : `${reliabilityTag} 現在のスコアは安全圏目安に届いています。英語筆記や専門科目の対策も続けましょう。`;

    return {
      preference,
      university,
      articleCount: validExperiences.length,
      sampleCount: scores.count,
      average: calibratedAvg,
      highest: roundToeic5(scores.highest),
      lowest: roundToeic5(scores.lowest),
      minimumTarget,
      safetyTarget,
      estimate: false,
      comment,
    };
  }

  const estimatedRange = getEstimatedScoreRange(university);
  return {
    preference,
    university,
    articleCount: validExperiences.length,
    sampleCount: 0,
    average: null,
    highest: null,
    lowest: null,
    minimumTarget: estimatedRange.minimum,
    safetyTarget: estimatedRange.safety,
    estimate: true,
    comment: `直近3年のスコア記載データがないため大学群からの推定です。${estimatedRange.comment}`,
  };
}

function getPdfUrl(value: string): string | null {
  const url = value.trim();
  const path = url.split(/[?#]/, 1)[0] ?? '';
  return /^https?:\/\//i.test(url) && path.toLocaleLowerCase().endsWith('.pdf')
    ? url
    : null;
}

function getGuidelineTargetUrl(value: string): string | null {
  const url = value.trim();
  if (!/^https?:\/\//i.test(url)) {
    return null;
  }

  try {
    const parsedUrl = new URL(url);
    if (/(^|\.)google\./i.test(parsedUrl.hostname) && parsedUrl.pathname === '/url') {
      for (const parameter of ['q', 'url']) {
        const destination = parsedUrl.searchParams.get(parameter);
        if (!destination) {
          continue;
        }
        let decodedDestination = destination;
        if (!/^https?:\/\//i.test(destination)) {
          try {
            decodedDestination = decodeURIComponent(destination);
          } catch {
            decodedDestination = destination;
          }
        }
        if (getPdfUrl(decodedDestination)) {
          return decodedDestination;
        }
      }
    }
  } catch {
    return url;
  }

  return url;
}

function isSavedGuidelinePdf(value: unknown): value is SavedGuidelinePdf {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return typeof record.id === 'string' &&
    typeof record.university === 'string' &&
    typeof record.faculty === 'string' &&
    typeof record.url === 'string' &&
    (typeof record.localUri === 'string' || record.localUri === null) &&
    typeof record.savedAt === 'string';
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === 'string');
}

function formatGuidelineSavedDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '保存日不明';
  }
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')} 保存`;
}

function deleteGuidelineFile(id: string, localUri: string | null): void {
  if (localUri) {
    try {
      // 削除処理のプレースホルダー
    } catch {}
  }
}

function TargetScoreAnalysisCard({
  analysis,
  currentScore,
}: {
  analysis: TargetScoreAnalysis;
  currentScore: number;
}) {
  const pointsNeeded = Math.max(analysis.safetyTarget - currentScore, 0);
  const progress = Math.min(
    Math.round((currentScore / analysis.safetyTarget) * 100),
    100,
  );

  return (
    <View style={styles.targetAnalysisCard}>
      <View style={styles.targetAnalysisHeading}>
        <View style={styles.preferenceRankBadge}>
          <Text style={styles.preferenceRankText}>第{analysis.preference}希望</Text>
        </View>
        <Text style={styles.targetAnalysisUniversity}>{analysis.university}</Text>
      </View>
      <Text style={styles.targetAnalysisRange}>
        目標目安: {roundToeic5(analysis.minimumTarget)}〜{roundToeic5(analysis.safetyTarget)}点
        {analysis.estimate ? '（推定）' : ''}
      </Text>
      {analysis.sampleCount > 0 ? (
        <Text style={styles.targetAnalysisStats}>
          合格者平均 {roundToeic5(analysis.average)}点 ／ 最高 {roundToeic5(analysis.highest)}点 ／ 最低 {roundToeic5(analysis.lowest)}点
          {'\n'}スコア記載 {analysis.sampleCount}件（有効合格データ・厳格検証済）・体験記 {analysis.articleCount}件
        </Text>
      ) : (
        <Text style={styles.targetAnalysisStats}>
          直近3年のスコア記載データなし・体験記 {analysis.articleCount}件
        </Text>
      )}
      <View style={styles.targetAnalysisProgressHeading}>
        <Text style={styles.targetAnalysisStats}>現在 {currentScore}点 ／ 安全圏目安 {roundToeic5(analysis.safetyTarget)}点</Text>
        <View
          style={[
            styles.targetAnalysisStatusBadge,
            pointsNeeded === 0 && styles.targetAnalysisStatusBadgeComplete,
          ]}
        >
          <Text
            style={[
              styles.targetAnalysisStatusText,
              pointsNeeded === 0 && styles.targetAnalysisStatusTextComplete,
            ]}
          >
            {pointsNeeded === 0 ? '安全圏クリア！' : `あと +${Math.max(0, roundTo5(pointsNeeded))} 点`}
          </Text>
        </View>
      </View>
      <View
        accessibilityLabel={`現在のスコア達成率 ${progress}%`}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: progress }}
        style={styles.targetAnalysisProgressTrack}
      >
        <View style={[styles.targetAnalysisProgressFill, { width: `${progress}%` }]} />
      </View>
      <Text style={styles.targetAnalysisComment}>{analysis.comment}</Text>
    </View>
  );
}

const BOOK_RANK_LIST = computeBookRankings('');
const BOOK_RANK_MAP: Record<string, { rank: number; count: number }> = {};
BOOK_RANK_LIST.forEach((b, i) => { BOOK_RANK_MAP[b.title] = { rank: i + 1, count: b.mentionCount }; });
// カテゴリー（科目）ごとに1位から順位を振り直す
const groupedBySubject: Record<string, Array<{ title: string; count: number; origRank: number }>> = {};
for (const b of referenceBooks) {
  const entry = BOOK_RANK_MAP[b.title];
  if (!entry) continue;
  if (!groupedBySubject[b.subject]) groupedBySubject[b.subject] = [];
  groupedBySubject[b.subject].push({ title: b.title, count: entry.count, origRank: entry.rank });
}
for (const subject of Object.keys(groupedBySubject)) {
  groupedBySubject[subject].sort((a, b) => (b.count !== a.count ? b.count - a.count : a.origRank - b.origRank));
  groupedBySubject[subject].forEach((item, idx) => {
    BOOK_RANK_MAP[item.title] = { rank: idx + 1, count: item.count };
  });
}


const isValidUniversityName = (name: string): boolean => {
  const n = name.trim();
  if (!n || n.length > 22) return false;
  if (/可能|実施|一覧|まとめ|対策|体験記|編入試験|合格|比較|おすすめ|について|とは|方法|スケジュール|倍率|難易度|過去問|参考書|TOEIC|GPA|席次/.test(n)) return false;
  return /(大学|学院|大学校)$/.test(n);
};

export default function App() {
  const [syncRevision, setSyncRevision] = useState(0);
  const [remoteRawArticles, setRemoteRawArticles] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;
    void syncRemoteExperiences().then((fetched) => {
      if (isMounted && Array.isArray(fetched) && fetched.length > 0) {
        setRemoteRawArticles(fetched);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // ローカル同梱記事＋リモート自動取得記事を統合した全記事（体験記タブ表示用）
  const articles = useMemo<Article[]>(() => {
    if (remoteRawArticles.length === 0) return baseArticles;
    const seenUrls = new Set(baseArticles.map((a) => String(a.url || '').trim()).filter(Boolean));
    const extras: Article[] = [];
    for (const raw of remoteRawArticles) {
      const u = String(raw?.url || '').trim();
      if (!u || seenUrls.has(u)) continue;
      seenUrls.add(u);
      const lowerU = u.toLowerCase();
      const src: ArticleSource =
        lowerU.includes('note.com') || lowerU.includes('note.mu')
          ? 'note'
          : lowerU.includes('zenpen-kosen.com') || lowerU.includes('zenpen')
          ? 'ZENPEN'
          : lowerU.includes('hennyu-online.com')
          ? 'オンライン編入学院'
          : ['ZENPEN', 'note', 'オンライン編入学院', 'その他'].includes(raw?.source)
          ? raw.source
          : 'その他';
      extras.push({
        ...raw,
        id: String(raw.id || Math.random()),
        title: String(raw.title || ''),
        university: String(raw.university || ''),
        url: u,
        source: src,
      });
    }
    return extras.length > 0 ? [...extras, ...baseArticles] : baseArticles;
  }, [remoteRawArticles]);

  // TOEICスコア分布・合格目安・大学別カウント用の重複排除済み記事
  const deduplicatedArticles = useMemo<Article[]>(() => {
    return deduplicateExperiences(articles) as Article[];
  }, [articles]);

  const universityCandidates = useMemo(() => {
    const counts = deduplicatedArticles.reduce<Record<string, number>>((acc, art) => {
      const uni = art.university.trim();
      if (uni) acc[uni] = (acc[uni] ?? 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts)
      .map(([university, count]) => ({ university, count }))
      .sort((a, b) => b.count - a.count || a.university.localeCompare(b.university, 'ja'));
  }, [deduplicatedArticles, remoteRawArticles.length]);

  return (
    <SafeAreaProvider>
      <AppContent
        deduplicatedArticles={deduplicatedArticles}
        articles={articles} />
    </SafeAreaProvider>
  );
}

const MATH_VIDEO_LESSONS: any[] = [];

const normalizeUniversityName = (name) => String(name || "").trim().replace(/\s+/g, "");

function AppContent({
  articles: propArticles,
  deduplicatedArticles: propDeduplicatedArticles,
}: {
  articles?: Article[];
  deduplicatedArticles?: Article[];
} = {}) {
  const articles = propArticles ?? baseArticles;
  const deduplicatedArticles = propDeduplicatedArticles ?? deduplicateExperiences(articles) as Article[];
  const insets = useSafeAreaInsets();
  const isDarkTheme = useAutoTimeTheme();
  const [syncRevision, setSyncRevision] = useState(0);
  const [selectedVideoCategory, setSelectedVideoCategory] = useState<'すべて' | '微分積分' | '線形代数' | '微分方程式' | '確率統計'>('すべて');
  const [watchedVideoIds, setWatchedVideoIds] = useState<string[]>([]);
  const [isLoadingWatchedMathVideos, setIsLoadingWatchedMathVideos] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    const loadWatchedVideos = async () => {
      try {
        const raw = await AsyncStorage.getItem('hennyu_watched_math_videos_v1');
        if (raw && isMounted) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setWatchedVideoIds(parsed.map(String));
          }
        }
      } catch (e) {
        // ignore
      } finally {
        if (isMounted) setIsLoadingWatchedMathVideos(false);
      }
    };
    void loadWatchedVideos();
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleWatchedVideo = async (id: string) => {
    const nextList = watchedVideoIds.includes(id)
      ? watchedVideoIds.filter((videoId) => videoId !== id)
      : [...watchedVideoIds, id];
    setWatchedVideoIds(nextList);
    try {
      await AsyncStorage.setItem('hennyu_watched_math_videos_v1', JSON.stringify(nextList));
    } catch (e) {
      // ignore
    }
  };

  const filteredVideos = selectedVideoCategory === 'すべて'
    ? MATH_VIDEO_LESSONS
    : MATH_VIDEO_LESSONS.filter((video) => video.category === selectedVideoCategory);
  const [targetFaculties, setTargetFaculties] = useState<Record<string, string>>({});
  const [isLoadingTargetFaculties, setIsLoadingTargetFaculties] = useState(true);
  useEffect(() => {
    let isMounted = true;
    const loadTargetFaculties = async () => {
      try {
        const raw = await AsyncStorage.getItem(TARGET_FACULTIES_STORAGE_KEY);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            throw new Error('志望学科データの形式が正しくありません。');
          }
          const faculties: Record<string, string> = {};
          for (const [key, value] of Object.entries(parsed)) {
            if (typeof value !== 'string') {
              throw new Error('志望学科データの形式が正しくありません。');
            }
            faculties[key] = value;
          }
          if (isMounted) {
            setTargetFaculties(faculties);
          }
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : '志望学科データを読み込めませんでした。';
        Alert.alert('志望学科を読み込めません', detail);
      } finally {
        if (isMounted) {
          setIsLoadingTargetFaculties(false);
        }
      }
    };
    void loadTargetFaculties();
    return () => {
      isMounted = false;
    };
  }, []);
  useEffect(() => {
    if (isLoadingTargetFaculties) {
      return;
    }

    void AsyncStorage.setItem(
      TARGET_FACULTIES_STORAGE_KEY,
      JSON.stringify(targetFaculties),
    ).catch((error: unknown) => {
      const detail = error instanceof Error ? error.message : '志望学科データを書き込めませんでした。';
      Alert.alert('志望学科を保存できません', detail);
    });
  }, [isLoadingTargetFaculties, targetFaculties]);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [favoriteArticleIds, setFavoriteArticleIds] = useState<string[]>([]);
  const [isLoadingFavoriteArticles, setIsLoadingFavoriteArticles] = useState(true);
  const [articleListMode, setArticleListMode] = useState<ArticleListMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [librarySubject, setLibrarySubject] = useState<'すべて' | LibrarySubject>('すべて');
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [mathSubtab, setMathSubtab] = useState<'pastExam' | 'videos'>('pastExam');
  const [studySubtab, setStudySubtab] = useState<'math' | 'toeic' | 'interview' | 'essay'>('math');
  const [todayDateKey, setTodayDateKey] = useState(getLocalDateKey);
  const [currentBestScore, setCurrentBestScore] = useState('730');
  const [targetScore, setTargetScore] = useState('800');
  const [toeicGoalDate, setToeicGoalDate] = useState('2027-03-11');
  const [isEditingToeicGoalDate, setIsEditingToeicGoalDate] = useState(false);
  const [toeicGoalDateDraft, setToeicGoalDateDraft] = useState('2027-03-11');
  const [targetUniversities, setTargetUniversities] = useState<string[]>([]);
  const [examSchedules, setExamSchedules] = useState<ExamScheduleMap>({});
  const [isLoadingExamSchedules, setIsLoadingExamSchedules] = useState(true);
  const [pendingPickerUniversity, setPendingPickerUniversity] = useState<string>('');
  const [pendingCustomProgram, setPendingCustomProgram] = useState<string>('');
  const [isLoadingTargetUniversities, setIsLoadingTargetUniversities] = useState(true);
  const [selectedPreferenceIndex, setSelectedPreferenceIndex] = useState<number | null>(null);
  const [universityPickerQuery, setUniversityPickerQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<TargetScoreAnalysis[] | null>(null);
  const [researchModalVisible, setResearchModalVisible] = useState(false);
  const [researchUniversity, setResearchUniversity] = useState('');
  const [researchPageUrl, setResearchPageUrl] = useState('');
  const [researchPageKey, setResearchPageKey] = useState(0);
  const [currentWebUrl, setCurrentWebUrl] = useState('');
  const [researchNavigationHistory, setResearchNavigationHistory] = useState<string[]>([]);
  const [researchLoading, setResearchLoading] = useState(false);
  const [researchError, setResearchError] = useState('');
  const [savedGuidelinePdfs, setSavedGuidelinePdfs] = useState<SavedGuidelinePdf[]>([]);
  const [isLoadingSavedGuidelines, setIsLoadingSavedGuidelines] = useState(true);
  const [researchLibrarySection, setResearchLibrarySection] = useState<'search' | 'saved'>('search');
  const [selectSavedTabAfterLoad, setSelectSavedTabAfterLoad] = useState(false);
  const [isSearchPanelOpen, setIsSearchPanelOpen] = useState(true);
  const [showGuidelineSaveForm, setShowGuidelineSaveForm] = useState(false);
  const [guidelineSaveUniversity, setGuidelineSaveUniversity] = useState('');
  const [guidelineSaveFaculty, setGuidelineSaveFaculty] = useState('');
  const [guidelineSaveError, setGuidelineSaveError] = useState('');
  const [isSavingGuideline, setIsSavingGuideline] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadFavoriteArticles = async () => {
      try {
        const storedValue = await AsyncStorage.getItem(FAVORITE_ARTICLES_STORAGE_KEY);
        if (storedValue !== null) {
          const parsed: unknown = JSON.parse(storedValue);
          if (!Array.isArray(parsed) || parsed.some((id) => typeof id !== 'string')) {
            throw new Error('お気に入り体験記データの形式が正しくありません。');
          }
          const knownArticleIds = new Set(articles.map((article) => article.id));
          const validIds = [...new Set(parsed)].filter((id) => knownArticleIds.has(id));
          if (isMounted) {
            setFavoriteArticleIds(validIds);
          }
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'お気に入り体験記を読み込めませんでした。';
        Alert.alert('お気に入りを読み込めません', detail);
      } finally {
        if (isMounted) {
          setIsLoadingFavoriteArticles(false);
        }
      }
    };
    void loadFavoriteArticles();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (isLoadingFavoriteArticles) {
      return;
    }

    void AsyncStorage.setItem(
      FAVORITE_ARTICLES_STORAGE_KEY,
      JSON.stringify(favoriteArticleIds),
    ).catch((error: unknown) => {
      const detail = error instanceof Error ? error.message : 'お気に入り体験記を保存できませんでした。';
      Alert.alert('お気に入りを保存できません', detail);
    });
  }, [favoriteArticleIds, isLoadingFavoriteArticles]);

  useEffect(() => {
    const timer = setInterval(() => {
      const currentDateKey = getLocalDateKey();
      setTodayDateKey((previousDateKey) => (
        previousDateKey === currentDateKey ? previousDateKey : currentDateKey
      ));
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  const dailyQuoteIndex = getDailyQuoteIndex(todayDateKey);
  const todayQuote = DAILY_MOTIVATIONAL_QUOTES[dailyQuoteIndex];

  useEffect(() => {
    let isMounted = true;
    const loadSavedGuidelines = async () => {
      try {
        const storedValue = await AsyncStorage.getItem(SAVED_GUIDELINE_PDFS_KEY);
        if (storedValue === null) {
          return;
        }
        const parsedValue: unknown = JSON.parse(storedValue);
        if (!Array.isArray(parsedValue) || !parsedValue.every(isSavedGuidelinePdf)) {
          throw new Error('保存データの形式が正しくありません。');
        }
        if (isMounted) {
          setSavedGuidelinePdfs(parsedValue);
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : '保存データを読み込めませんでした。';
        Alert.alert('保存済み一覧を読み込めません', detail);
      } finally {
        if (isMounted) {
          setIsLoadingSavedGuidelines(false);
        }
      }
    };

    void loadSavedGuidelines();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadTargetUniversities = async () => {
      try {
        const storedValue = await AsyncStorage.getItem(TARGET_UNIVERSITIES_KEY);
        if (storedValue === null) {
          return;
        }
        const parsedValue: unknown = JSON.parse(storedValue);
        if (!isStringArray(parsedValue)) {
          throw new Error('志望校データの形式が正しくありません。');
        }
        const universities = parsedValue
          .filter(Boolean)
          .map((university) => university.trim())
          .filter(Boolean);
        if (isMounted) {
          setTargetUniversities(universities);
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : '志望校データを読み込めませんでした。';
        Alert.alert('志望校を読み込めません', detail);
      } finally {
        if (isMounted) {
          setIsLoadingTargetUniversities(false);
        }
      }
    };

    void loadTargetUniversities();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (isLoadingTargetUniversities) {
      return;
    }

    void AsyncStorage.setItem(
      TARGET_UNIVERSITIES_KEY,
      JSON.stringify(targetUniversities),
    ).catch((error: unknown) => {
      const detail = error instanceof Error ? error.message : '志望校データを書き込めませんでした。';
      Alert.alert('志望校を保存できません', detail);
    });
  }, [isLoadingTargetUniversities, targetUniversities]);

  useEffect(() => {
    let isMounted = true;
    const loadExamSchedules = async () => {
      try {
        const raw = await AsyncStorage.getItem(EXAM_SCHEDULE_STORAGE_KEY);
        if (raw === null) {
          return;
        }
        const parsed: unknown = JSON.parse(raw);
        if (!isExamScheduleMap(parsed)) {
          throw new Error('試験日データの形式が正しくありません。');
        }
        if (isMounted) {
          setExamSchedules(parsed);
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : '試験日データを読み込めませんでした。';
        Alert.alert('試験日を読み込めません', detail);
      } finally {
        if (isMounted) {
          setIsLoadingExamSchedules(false);
        }
      }
    };
    void loadExamSchedules();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (isLoadingExamSchedules) {
      return;
    }
    void AsyncStorage.setItem(
      EXAM_SCHEDULE_STORAGE_KEY,
      JSON.stringify(examSchedules),
    ).catch((error: unknown) => {
      const detail = error instanceof Error ? error.message : '試験日データを書き込めませんでした。';
      Alert.alert('試験日を保存できません', detail);
    });
  }, [examSchedules, isLoadingExamSchedules]);

  useEffect(() => {
    if (
      researchModalVisible &&
      !isLoadingSavedGuidelines &&
      selectSavedTabAfterLoad
    ) {
      setResearchLibrarySection(savedGuidelinePdfs.length > 0 ? 'saved' : 'search');
      setSelectSavedTabAfterLoad(false);
    }
  }, [
    isLoadingSavedGuidelines,
    researchModalVisible,
    selectSavedTabAfterLoad,
    savedGuidelinePdfs.length,
  ]);

  const favoriteArticleIdSet = useMemo(
    () => new Set(favoriteArticleIds),
    [favoriteArticleIds],
  );
  const toggleFavoriteArticle = (articleId: string) => {
    setFavoriteArticleIds((currentIds) => (
      currentIds.includes(articleId)
        ? currentIds.filter((id) => id !== articleId)
        : [...currentIds, articleId]
    ));
  };
  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();

    return articles
      .filter((article) => (
        (articleListMode === 'all' || favoriteArticleIdSet.has(article.id)) &&
        (sourceFilter === 'all' || article.source === sourceFilter) &&
        (!query || `${article.title} ${article.university}`.toLocaleLowerCase().includes(query))
      ))
      .sort((left, right) => getArticleYear(right.title) - getArticleYear(left.title));
  }, [articleListMode, favoriteArticleIdSet, searchQuery, sourceFilter]);

  const targetUniversitySummaries = useMemo(
    () => targetUniversities.map((university) => {
      const universityArticles = (() => { const norm = normalizeUniversityName(university); return deduplicatedArticles.filter((a) => normalizeUniversityName(a.university) === norm || a.university.includes(university)); })();
      return {
        articleCount: universityArticles.length,
        ...getScoreSummary(universityArticles),
      };
    }),
    [targetUniversities],
  );
  const targetItems = useMemo(
    () => targetUniversities.map((university, index) => {
      const facultyKey = getTargetFacultyStorageKey(index, university);
      const faculty = Object.prototype.hasOwnProperty.call(targetFaculties, facultyKey)
        ? targetFaculties[facultyKey]
        : targetFaculties[university] ?? '';
      return { university, faculty };
    }),
    [targetFaculties, targetUniversities],
  );
  const preferenceCountdowns = useMemo(() => {
    const today = new Date();
    return targetItems.flatMap((target, index) => {
      const schedule = getExamScheduleEntry(examSchedules, target, index);
      const examDate = parseExamDate(schedule?.examDate);
      return examDate
        ? [{
          rank: index + 1,
          university: target.university,
          faculty: target.faculty,
          daysLeft: getDaysUntil(today, examDate),
          examDate: schedule?.examDate ?? '',
        }]
        : [];
    });
  }, [examSchedules, targetItems, todayDateKey]);
  const commitUniversityAndProgram = (univName: string, programName: string) => {
    if (selectedPreferenceIndex === null) {
      Alert.alert('志望校を選択できません', '追加または変更する志望校を選び直してください。');
      return;
    }

    const index = selectedPreferenceIndex;
    if (index >= targetUniversities.length && targetUniversities.length >= MAX_TARGET_UNIVERSITIES) {
      Alert.alert('志望校は最大5校までです', '志望校を削除してから追加してください。');
      setSelectedPreferenceIndex(null);
      return;
    }

    const previousUniversity = targetUniversities[index];
    setTargetFaculties((current) => {
      const next = { ...current };
      if (previousUniversity) {
        delete next[getTargetFacultyStorageKey(index, previousUniversity)];
      }
      next[getTargetFacultyStorageKey(index, univName)] = programName.trim();
      return next;
    });
    setPendingPickerUniversity('');
    setPendingCustomProgram('');
    updateTargetUniversity(index, univName);
    setSelectedPreferenceIndex(null);
    setUniversityPickerQuery('');
  };

  const filteredUniversityCandidates = useMemo(() => {
    const countMap = new Map<string, number>();
    universityCandidates.forEach((item) => {
      countMap.set(item.university, item.count);
    });
    const catalogList = KOSEN_TRANSFER_CATALOG.map((entry) => ({
      university: entry.university,
      category: entry.category,
      count: countMap.get(entry.university) ?? 0,
    }));
    const q = universityPickerQuery.trim().toLowerCase();
    if (!q) return catalogList;
    return catalogList.filter(
      (item) =>
        item.university.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [universityCandidates, universityPickerQuery]);
  const researchQuickUniversities = useMemo(() => {
    const savedUniversities = targetUniversities.filter((university) => university.trim());
    return savedUniversities.length
      ? savedUniversities
      : universityCandidates.slice(0, 5).map(({ university }) => university);
  }, [targetUniversities]);
  const resolvedCurrentWebUrl = getGuidelineTargetUrl(currentWebUrl) ?? currentWebUrl;
  const canSaveCurrentGuideline = /^https?:\/\//i.test(resolvedCurrentWebUrl) &&
    !/^https?:\/\/(?:[^/]+\.)?google\./i.test(resolvedCurrentWebUrl);
  const isLocalGuidelinePage = researchPageUrl.startsWith('file://');
  const currentScoreValue = Number(currentBestScore) || 0;
  const targetScoreValue = Number(targetScore) || 0;
  const achievementRate = targetScoreValue > 0
    ? Math.min((currentScoreValue / targetScoreValue) * 100, 100)
    : 0;
  const recommendedOverallTarget = analysisResults?.length
    ? Math.max(...analysisResults.map((analysis) => analysis.safetyTarget))
    : 0;

  const updateTargetUniversity = (index: number, university: string) => {
    const normalizedUniversity = university.trim();
    if (index >= targetUniversities.length && targetUniversities.length >= MAX_TARGET_UNIVERSITIES) {
      Alert.alert('志望校は最大5校までです', '志望校を削除してから追加してください。');
      return;
    }
    setTargetUniversities((current) => {
      if (index >= current.length) {
        if (current.length >= MAX_TARGET_UNIVERSITIES) {
          return current;
        }
        return normalizedUniversity
          ? [...current, normalizedUniversity]
          : current;
      }
      if (!normalizedUniversity) {
        return current.filter((_, slotIndex) => slotIndex !== index);
      }
      return current.map((value, slotIndex) =>
        slotIndex === index ? normalizedUniversity : value,
      );
    });
    setAnalysisResults(null);
    setIsAnalyzing(false);
  };
  const openPreferencePicker = (index: number, currentUniversity = '') => {
    if (isLoadingTargetUniversities || isLoadingTargetFaculties) {
      return;
    }
    if (index >= targetUniversities.length && targetUniversities.length >= MAX_TARGET_UNIVERSITIES) {
      return;
    }
    setSelectedPreferenceIndex(index);
    setUniversityPickerQuery(currentUniversity);
  };
  const removeTargetUniversity = (index: number) => {
    if (index < 0 || index >= targetUniversities.length) {
      return;
    }

    setTargetUniversities((current) =>
      current.filter((_, slotIndex) => slotIndex !== index),
    );
    setTargetFaculties((current) => {
      const next: Record<string, string> = {};
      Object.entries(current).forEach(([key, faculty]) => {
        if (!/^\d+::/.test(key)) {
          next[key] = faculty;
        }
      });
      targetUniversities.forEach((university, oldIndex) => {
        if (oldIndex === index) {
          return;
        }
        const oldKey = getTargetFacultyStorageKey(oldIndex, university);
        const faculty = Object.prototype.hasOwnProperty.call(current, oldKey)
          ? current[oldKey]
          : current[university] ?? '';
        const nextIndex = oldIndex > index ? oldIndex - 1 : oldIndex;
        next[getTargetFacultyStorageKey(nextIndex, university)] = faculty;
      });
      return next;
    });
    setAnalysisResults(null);
    setIsAnalyzing(false);
  };
  const selectUniversity = (university: string) => {
    if (selectedPreferenceIndex === null) {
      return;
    }

    if (university.trim()) {
      updateTargetUniversity(selectedPreferenceIndex, university);
      setTargetFaculties((current) => {
        const key = getTargetFacultyStorageKey(selectedPreferenceIndex, university.trim());
        return Object.prototype.hasOwnProperty.call(current, key)
          ? current
          : { ...current, [key]: '' };
      });
    } else {
      removeTargetUniversity(selectedPreferenceIndex);
    }
    setSelectedPreferenceIndex(null);
    setUniversityPickerQuery('');
  };
  const runAiAnalysis = () => {
    if (targetUniversities.every((university) => !university.trim())) {
      return;
    }

    setAnalysisResults(null);
    setIsAnalyzing(true);
  };
  const openResearchModal = () => {
    setResearchUniversity(
      targetUniversities.find((university) => university.trim()) ??
        universityCandidates[0]?.university ??
        '',
    );
    setResearchLibrarySection(
      !isLoadingSavedGuidelines && savedGuidelinePdfs.length > 0 ? 'saved' : 'search',
    );
    setSelectSavedTabAfterLoad(isLoadingSavedGuidelines);
    setResearchPageUrl('');
    setCurrentWebUrl('');
    setResearchNavigationHistory([]);
    setResearchLoading(false);
    setIsSearchPanelOpen(true);
    setShowGuidelineSaveForm(false);
    setResearchModalVisible(true);
    setResearchError('');
  };
  const selectResearchUniversity = (university: string) => {
    setResearchUniversity(university);
    startGuidelineSearch(university);
  };
  const loadResearchPage = (url: string) => {
    setResearchPageUrl(url);
    setCurrentWebUrl(url);
    setResearchNavigationHistory([url]);
    setResearchPageKey((key) => key + 1);
    const resolvedUrl = getGuidelineTargetUrl(url) ?? url;
    setIsSearchPanelOpen(!(getPdfUrl(resolvedUrl) || url.startsWith('file://')));
    setResearchError('');
    setResearchLoading(true);
  };
  const startGuidelineSearch = (searchQuery = researchUniversity) => {
    const university = searchQuery.trim();
    if (!university) {
      setResearchError('大学名を入力または選択してください。');
      return;
    }

    setResearchUniversity(university);
    setShowGuidelineSaveForm(false);
    loadResearchPage(
      `https://www.google.com/search?q=${encodeURIComponent(`${university} 編入 募集要項`)}`,
    );
  };
  const handleResearchNavigation = (navigationState: { url: string }) => {
    setCurrentWebUrl(navigationState.url);
    setResearchNavigationHistory((current) =>
      current[current.length - 1] === navigationState.url
        ? current
        : [...current, navigationState.url].slice(-30),
    );
    const resolvedUrl = getGuidelineTargetUrl(navigationState.url) ?? navigationState.url;
    const pdfUrl = getPdfUrl(resolvedUrl);
    if (pdfUrl) {
      setIsSearchPanelOpen(false);
    }
  };
  const handleResearchNavigationRequest = (request: { url: string }) => {
    const resolvedUrl = getGuidelineTargetUrl(request.url) ?? request.url;
    const pdfUrl = getPdfUrl(resolvedUrl);
    if (pdfUrl) {
      setIsSearchPanelOpen(false);
    }
    return true;
  };
  const returnToPreviousResearchPage = () => {
    if (researchNavigationHistory.length > 1) {
      const previousHistory = researchNavigationHistory.slice(0, -1);
      const previousUrl = previousHistory[previousHistory.length - 1];
      setResearchNavigationHistory(previousHistory);
      setResearchPageUrl(previousUrl);
      setCurrentWebUrl(previousUrl);
      setResearchPageKey((key) => key + 1);
      setResearchLoading(true);
      return;
    }

    setResearchPageUrl('');
    setCurrentWebUrl('');
    setResearchNavigationHistory([]);
    setResearchLoading(false);
  };
  const beginSavingGuideline = () => {
    if (!currentWebUrl) {
      setResearchError('先に募集要項ページまたはPDFを開いてください。');
      return;
    }

    setGuidelineSaveUniversity(researchUniversity.trim());
    setGuidelineSaveFaculty('');
    setGuidelineSaveError('');
    setShowGuidelineSaveForm(true);
    setResearchError('');
  };
  const handleConfirmSave = async () => {
    const url = currentWebUrl.trim();
    const university = guidelineSaveUniversity.trim();
    const faculty = guidelineSaveFaculty.trim();
    if (!/^https?:\/\//i.test(url) || !university || !faculty) {
      setGuidelineSaveError('大学名と学部・学科名を入力してください。');
      return;
    }

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let localUri: string | null = null;
    let downloadError = '';
    const pdfUrl = getPdfUrl(getGuidelineTargetUrl(url) ?? url);
    if (pdfUrl) {
      try {
        localUri = null;
      } catch (error) {
        downloadError = error instanceof Error ? error.message : 'PDFをダウンロードできませんでした。';
        try {
          deleteGuidelineFile(id, null);
        } catch (cleanupError) {
          const detail = cleanupError instanceof Error
            ? cleanupError.message
            : '一時ファイルを削除できませんでした。';
          downloadError = `${downloadError} ${detail}`;
        }
      }
    }

    const savedGuideline: SavedGuidelinePdf = {
      id,
      university,
      faculty,
      url,
      localUri,
      savedAt: new Date().toISOString(),
    };
    const nextGuidelines = [savedGuideline, ...savedGuidelinePdfs];
    try {
      await AsyncStorage.setItem(
        SAVED_GUIDELINE_PDFS_KEY,
        JSON.stringify(nextGuidelines),
      );
      setSavedGuidelinePdfs(nextGuidelines);
      setShowGuidelineSaveForm(false);
      setResearchLibrarySection('saved');
      setSelectSavedTabAfterLoad(false);
      setResearchError('');
      setGuidelineSaveError('');
      Alert.alert('保存完了', '募集要項をライブラリに保存しました');
      if (downloadError) {
        Alert.alert(
          'PDF本体は保存できませんでした',
          `ページURLは保存済みです。\n${downloadError}`,
        );
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : '保存データを書き込めませんでした。';
      let cleanupDetail = '';
      try {
        deleteGuidelineFile(id, localUri);
      } catch (cleanupError) {
        cleanupDetail = cleanupError instanceof Error
          ? ` 端末内の一時ファイル削除にも失敗しました: ${cleanupError.message}`
          : ' 端末内の一時ファイル削除にも失敗しました。';
      }
      Alert.alert('募集要項を保存できません', `${detail}${cleanupDetail}`);
    }
  };
  const openSavedGuideline = (savedGuideline: SavedGuidelinePdf) => {
    const savedWebUrl = getGuidelineTargetUrl(savedGuideline.url);
    let url = savedWebUrl ?? '';
    if (!url && savedGuideline.localUri?.startsWith('file://')) {
      url = savedGuideline.localUri;
    }
    if (!url) {
      Alert.alert('募集要項を開けません', '保存データに有効なWeb URLまたは端末内PDFがありません。');
      return;
    }
    setResearchLibrarySection('search');
    setSelectSavedTabAfterLoad(false);
    setResearchModalVisible(true);
    setResearchUniversity(savedGuideline.university);
    setShowGuidelineSaveForm(false);
    loadResearchPage(url);
  };
  const deleteSavedGuideline = (savedGuideline: SavedGuidelinePdf) => {
    Alert.alert(
      '保存済みPDFを削除',
      `${savedGuideline.university} ${savedGuideline.faculty} を一覧から削除しますか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              const nextGuidelines = savedGuidelinePdfs.filter(({ id }) => id !== savedGuideline.id);
              try {
                deleteGuidelineFile(savedGuideline.id, savedGuideline.localUri);
                await AsyncStorage.setItem(
                  SAVED_GUIDELINE_PDFS_KEY,
                  JSON.stringify(nextGuidelines),
                );
                setSavedGuidelinePdfs(nextGuidelines);
              } catch (error) {
                const detail = error instanceof Error ? error.message : '削除を完了できませんでした。';
                Alert.alert('募集要項を削除できません', detail);
              }
            })();
          },
        },
      ],
    );
  };

  useEffect(() => {
    if (!isAnalyzing) {
      return undefined;
    }

    const timeout = setTimeout(() => {
      const results = targetUniversities.flatMap((university, index) => {
        const normalizedUniversity = university.trim();
        return normalizedUniversity
          ? [createTargetScoreAnalysis(normalizedUniversity, index + 1, currentScoreValue)]
          : [];
      });

      setAnalysisResults(results);
      setIsAnalyzing(false);
    }, 600);

    return () => clearTimeout(timeout);
  }, [currentScoreValue, isAnalyzing, targetUniversities]);
  const overallToeicScores = useMemo(() => getScoreSummary(deduplicatedArticles), [deduplicatedArticles]);
  const zenpenArticleCount = articles.filter((article) => article.source === 'ZENPEN').length;
  const noteArticleCount = articles.filter((article) => article.source === 'note').length;
  const onlineArticleCount = articles.filter(
    (article) => article.source === 'オンライン編入学院',
  ).length;

  if (selectedArticle) {
    return (
      <SafeAreaView edges={['top']} style={styles.container}>
        <StatusBar style={isDarkTheme ? 'light' : 'dark'} />
        <View style={styles.articleHeader}>
          <View style={styles.articleHeaderActions}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setSelectedArticle(null)}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>← 一覧に戻る</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel={favoriteArticleIdSet.has(selectedArticle.id)
                ? 'お気に入りを解除'
                : 'お気に入りに登録'}
              accessibilityRole="button"
              onPress={() => toggleFavoriteArticle(selectedArticle.id)}
              style={[
                styles.articleFavoriteButton,
                {
                  backgroundColor: favoriteArticleIdSet.has(selectedArticle.id)
                    ? isDarkTheme ? '#4C1D2D' : '#FFF1F2'
                    : isDarkTheme ? '#1E293B' : '#F8FAFC',
                },
              ]}
            >
              <Text
                style={[
                  styles.articleFavoriteIcon,
                  {
                    color: favoriteArticleIdSet.has(selectedArticle.id)
                      ? '#E11D48'
                      : isDarkTheme ? '#CBD5E1' : '#64748B',
                  },
                ]}
              >
                {favoriteArticleIdSet.has(selectedArticle.id) ? '♥' : '♡'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                void Linking.openURL(selectedArticle.url).catch(() => {
                  Alert.alert('記事を開けませんでした', '元記事のURLをブラウザで開けません。');
                });
              }}
              style={styles.openOriginalArticleButton}
            >
              <Text style={styles.openOriginalArticleButtonText}>元記事を開く</Text>
            </TouchableOpacity>
          </View>
          <Text numberOfLines={2} style={styles.articleHeaderTitle}>
            {selectedArticle.title}
          </Text>
        </View>
        {selectedArticle.content?.trim() ? (
          <ScrollView
            contentContainerStyle={styles.articleContent}
            style={styles.webView}
          >
            <Text selectable style={styles.articleBody}>
              {selectedArticle.content}
            </Text>
          </ScrollView>
        ) : Platform.OS === 'web' ? (
          <View style={styles.webView}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#F1F5F9',
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: '#CBD5E1',
              }}
            >
              <Text style={{ fontSize: 12, color: '#475569', flex: 1 }}>
                ※ note等の外部サイトは表示がブロックされる場合があります
              </Text>
              <TouchableOpacity
                onPress={() => window.open(selectedArticle.url, '_blank', 'noopener,noreferrer')}
                style={{
                  backgroundColor: '#0F766E',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 6,
                  marginLeft: 8,
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                  別タブで記事を開く ↗
                </Text>
              </TouchableOpacity>
            </View>
            {React.createElement('iframe', {
              src: selectedArticle.url,
              title: selectedArticle.title || '体験記',
              style: { flex: 1, width: '100%', height: '100%', border: 'none' },
            })}
          </View>
        ) : (
          <WebView
            source={{ uri: selectedArticle.url }}
            style={styles.webView}
          />
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
      <StatusBar style={isDarkTheme ? 'light' : 'dark'} />
      <View key={syncRevision} style={{ flex: 1 }}>{activeTab === 'home' && (
        <View style={styles.tabContent}>
          <ScrollView
            contentContainerStyle={styles.homeContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.flexScrollView}
          >
            <View style={styles.homeHeader}>
              <Text style={styles.heading}>ホーム</Text>
            </View>

            <View
              style={[
                styles.quoteCard,
                {
                  backgroundColor: isDarkTheme ? '#183331' : '#ECFDF5',
                  borderColor: isDarkTheme ? '#2DD4BF' : '#A7F3D0',
                },
              ]}
            >
              <View style={styles.quoteCardLabelGroup}>
                <Text style={[styles.quoteCardLabel, { color: isDarkTheme ? '#CBD5E1' : '#475569' }]}>
                  今日の名言
                </Text>
              </View>
              <Text style={[styles.quoteCardText, { color: isDarkTheme ? '#F8FAFC' : '#134E4A' }]}>
                「{todayQuote.quote}」
              </Text>
              <View style={styles.quoteAttribution}>
                {todayQuote.role ? (
                  <Text style={[styles.quoteAuthorRole, { color: isDarkTheme ? '#CBD5E1' : '#64748B' }]}>
                    {todayQuote.role}
                  </Text>
                ) : null}
                <Text style={[styles.quoteAuthor, { color: isDarkTheme ? '#99F6E4' : '#0F766E' }]}>
                  ― {todayQuote.author}
                </Text>
              </View>
            </View>

            {/* 連続ログインカードは廃止 */}

            {preferenceCountdowns.length > 0 ? (
              <View style={styles.homeCountdownList}>
                {preferenceCountdowns.map((countdown) => {
                  const palette = countdown.rank === 1
                    ? {
                      background: isDarkTheme ? '#183331' : '#F0FDF4',
                      border: isDarkTheme ? '#2DD4BF' : '#86EFAC',
                      accent: isDarkTheme ? '#5EEAD4' : '#047857',
                      badgeBackground: isDarkTheme ? '#493A1B' : '#FEF3C7',
                    }
                    : countdown.rank === 2
                      ? {
                        background: isDarkTheme ? '#172B3B' : '#EFF6FF',
                        border: isDarkTheme ? '#60A5FA' : '#93C5FD',
                        accent: isDarkTheme ? '#93C5FD' : '#1D4ED8',
                        badgeBackground: isDarkTheme ? '#1E3A5F' : '#DBEAFE',
                      }
                      : countdown.rank === 3
                        ? {
                          background: isDarkTheme ? '#2C2540' : '#F5F3FF',
                          border: isDarkTheme ? '#8B5CF6' : '#C4B5FD',
                          accent: isDarkTheme ? '#C4B5FD' : '#6D28D9',
                          badgeBackground: isDarkTheme ? '#3B2E5A' : '#EDE9FE',
                        }
                        : countdown.rank === 4
                          ? {
                            background: isDarkTheme ? '#332719' : '#FFFBEB',
                            border: isDarkTheme ? '#D97706' : '#FCD34D',
                            accent: isDarkTheme ? '#FCD34D' : '#B45309',
                            badgeBackground: isDarkTheme ? '#4A3417' : '#FEF3C7',
                          }
                          : {
                            background: isDarkTheme ? '#361E2A' : '#FFF1F2',
                            border: isDarkTheme ? '#FB7185' : '#FDA4AF',
                            accent: isDarkTheme ? '#FDA4AF' : '#BE123C',
                            badgeBackground: isDarkTheme ? '#4B2635' : '#FFE4E6',
                          };
                  const countdownLabel = countdown.daysLeft > 0
                    ? `あと ${countdown.daysLeft} 日`
                    : countdown.daysLeft === 0
                      ? '本日が試験日です'
                      : '試験お疲れさまでした';

                  return (
                    <View
                      key={`${countdown.rank}-${countdown.university}`}
                      style={[
                        styles.homeCountdownCard,
                        {
                          backgroundColor: palette.background,
                          borderColor: palette.border,
                          flexDirection: 'column',
                          alignItems: 'stretch',
                        },
                      ]}
                    >
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`第${countdown.rank}希望 ${countdown.university}の試験日設定を開く`}
                        onPress={() => setActiveTab('mypage')}
                        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                      >
                        <View style={styles.homeCountdownSchool}>
                          <View style={[styles.homeCountdownNameRow, { marginBottom: 4 }]}>
                            <Text
                              style={[
                                styles.homeCountdownRankBadge,
                                { backgroundColor: palette.badgeBackground, color: palette.accent, fontSize: 11, paddingHorizontal: 8, paddingVertical: 3 },
                              ]}
                            >
                              {`第${countdown.rank}希望`}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.homeCountdownUniversity,
                                { color: isDarkTheme ? '#F8FAFC' : '#0F172A', fontSize: 19, fontWeight: '900', letterSpacing: -0.3 },
                              ]}
                            >
                              {countdown.university}
                            </Text>
                          </View>

                          <Text
                            numberOfLines={1}
                            style={[styles.homeCountdownMeta, { color: isDarkTheme ? '#CBD5E1' : '#475569', fontSize: 12 }]}
                          >
                            {countdown.faculty ? `${countdown.faculty} ・ ` : ''}
                            {formatExamDate(countdown.examDate)}
                          </Text>
                        </View>

                        <View style={styles.homeCountdownDaysColumn}>
                          <Text style={[styles.homeCountdownUntil, { color: palette.accent, fontSize: 11, fontWeight: '800' }]}>
                            {countdown.daysLeft > 0 ? '試験まで' : ''}
                          </Text>
                          {countdown.daysLeft > 0 ? (
                            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 2 }}>
                              <Text style={{ color: palette.accent, fontSize: 13, fontWeight: '800' }}>
                                {'あと'}
                              </Text>
                              <Text style={{ color: palette.accent, fontSize: 27, fontWeight: '900', lineHeight: 31, letterSpacing: -0.5 }}>
                                {countdown.daysLeft}
                              </Text>
                              <Text style={{ color: palette.accent, fontSize: 13, fontWeight: '800' }}>
                                {'日'}
                              </Text>
                            </View>
                          ) : (
                            <Text
                              numberOfLines={2}
                              style={[styles.homeCountdownDays, { color: palette.accent, fontSize: 15, fontWeight: '900' }]}
                            >
                              {countdownLabel}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>

                      <ApplicationTodoChecklist
                        accentColor={palette.accent}
                        embedded
                        isDarkTheme={isDarkTheme}
                        scopedRank={countdown.rank}
                        scopedUniversity={countdown.university}
                        targetUniversities={targetUniversities}
                      />
                    </View>
                  );
                })}
              </View>
            ) : (
              <>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="マイページの試験日設定を開く"
                  onPress={() => setActiveTab('mypage')}
                  style={[
                    styles.homeCountdownEmptyCard,
                    {
                      backgroundColor: isDarkTheme ? '#183331' : '#ECFDF5',
                      borderColor: isDarkTheme ? '#2DD4BF' : '#A7F3D0',
                    },
                  ]}
                >
                  <Text style={[styles.homeCountdownEmptyTitle, { color: isDarkTheme ? '#5EEAD4' : '#0F766E' }]}>
                    志望校の試験日
                  </Text>
                  <Text style={[styles.homeCountdownEmptyText, { color: isDarkTheme ? '#F8FAFC' : '#047857' }]}>
                    {targetItems.length > 0
                      ? '試験日を設定するとカウントダウンが表示されます'
                      : '志望校を設定するとカウントダウンが表示されます'}
                  </Text>
                </TouchableOpacity>

                <ApplicationTodoChecklist
                  isDarkTheme={isDarkTheme}
                  targetUniversities={targetUniversities}
                />
              </>
            )}
                      <HomeInspirationSection isDarkTheme={isDarkTheme} />
          </ScrollView>
        </View>
      )}
      {activeTab === 'articles' && (
        <View style={styles.tabContent}>
          <View style={[styles.homeHeader, { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12 }]}>
            <Text style={styles.heading}>編入体験記</Text>
          </View>
          <View style={[styles.listHeader, { paddingTop: 12 }]}>
            <View
              accessibilityRole="tablist"
              style={[
                styles.articleListSegments,
                { backgroundColor: isDarkTheme ? '#1E293B' : '#E8EDF1' },
              ]}
            >
              {([
                { value: 'all', label: `すべて (${articles.length})` },
                { value: 'favorites', label: `お気に入り (${favoriteArticleIds.length})` },
              ] as const).map((segment) => {
                const isSelected = articleListMode === segment.value;
                return (
                  <TouchableOpacity
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isSelected }}
                    key={segment.value}
                    onPress={() => setArticleListMode(segment.value)}
                    style={[
                      styles.articleListSegment,
                      isSelected && styles.articleListSegmentActive,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.articleListSegmentText,
                        { color: isSelected ? '#FFFFFF' : isDarkTheme ? '#CBD5E1' : '#475569' },
                      ]}
                    >
                      {segment.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.searchBox}>
              <Text style={styles.searchIcon}>⌕</Text>
              <TextInput
                accessibilityLabel="記事を検索"
                onChangeText={setSearchQuery}
                placeholder="タイトル・大学名で検索"
                placeholderTextColor="#8A94A6"
                returnKeyType="search"
                style={styles.searchInput}
                value={searchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  accessibilityLabel="検索をクリア"
                  accessibilityRole="button"
                  onPress={() => setSearchQuery('')}
                  style={styles.clearButton}
                >
                  <Text style={styles.clearButtonText}>×</Text>
                </TouchableOpacity>
              )}
            </View>
            <ScrollView
              contentContainerStyle={styles.sourceFiltersContent}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.sourceFilters}
            >
              {sourceFilters.map((filter) => {
                const isSelected = sourceFilter === filter.value;

                return (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    key={filter.value}
                    onPress={() => setSourceFilter(filter.value)}
                    style={[
                      styles.sourceFilterChip,
                      isSelected && styles.sourceFilterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sourceFilterText,
                        isSelected && styles.sourceFilterTextActive,
                      ]}
                    >
                      {filter.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
        </ScrollView>
            <Text style={styles.resultCount}>
              {filteredArticles.length}件の体験談
            </Text>
          </View>
          <FlatList
            contentContainerStyle={styles.listContent}
            data={filteredArticles}
            keyExtractor={(item) => item.id}
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={5}
            removeClippedSubviews={true}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>
                  {articleListMode === 'favorites' && favoriteArticleIds.length === 0
                    ? 'お気に入りはまだありません'
                    : '記事が見つかりません'}
                </Text>
                <Text style={styles.emptyDescription}>
                  {articleListMode === 'favorites' && favoriteArticleIds.length === 0
                    ? '体験記のハートを押すと、ここに保存されます。'
                    : '検索キーワードや絞り込み条件を変更してください。'}
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const universityColor = getUniversityColor(item.university, isDarkTheme);
              const darkSourcePalette = darkSourceBadgePalettes[item.source];
              const yearMatch = item.title.match(/^(\d{4}年)[：:]\s*/);
              const isFavorite = favoriteArticleIdSet.has(item.id);

              return (
                <View
                  style={[
                    styles.articleCard,
                    isDarkTheme && { borderColor: '#475569' },
                  ]}
                >
                  <TouchableOpacity
                    accessibilityRole="button"
                    activeOpacity={0.75}
                    onPress={() => setSelectedArticle(item)}
                    style={styles.articleCardContent}
                  >
                    <View
                      style={[
                        styles.universityPanel,
                        {
                          backgroundColor: universityColor.bg,
                          borderColor: universityColor.border,
                        },
                      ]}
                    >
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={[styles.universityName, { color: universityColor.text }]}>
                        {item.university}
                      </Text>
                    </View>
                    <View style={styles.titlePanel}>
                      <View style={styles.titleContent}>
                        {yearMatch && (
                          <View
                            style={[
                              styles.yearBadge,
                              {
                                backgroundColor: universityColor.bg,
                                borderColor: universityColor.border,
                              },
                            ]}
                          >
                            <Text style={[styles.yearBadgeText, { color: universityColor.text }]}>
                              {yearMatch[1]}
                            </Text>
                          </View>
                        )}
                        <Text numberOfLines={3} style={styles.cardTitle}>
                          {yearMatch ? item.title.slice(yearMatch[0].length) : item.title}
                        </Text>
                        <View
                          style={[
                            styles.sourceBadge,
                            item.source === 'ZENPEN'
                              ? styles.zenpenSourceBadge
                              : item.source === 'note'
                                ? styles.noteSourceBadge
                                : styles.onlineHennyuSourceBadge,
                            isDarkTheme && {
                              backgroundColor: darkSourcePalette.backgroundColor,
                              borderColor: darkSourcePalette.borderColor,
                              borderWidth: 1,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.sourceBadgeText,
                              item.source === 'ZENPEN'
                                ? styles.zenpenSourceBadgeText
                                : item.source === 'note'
                                  ? styles.noteSourceBadgeText
                                  : styles.onlineHennyuSourceBadgeText,
                              isDarkTheme && { color: darkSourcePalette.color },
                            ]}
                          >
                            {item.source}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.cardArrow}>›</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityLabel={isFavorite ? 'お気に入りを解除' : 'お気に入りに登録'}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isFavorite }}
                    hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
                    onPress={() => toggleFavoriteArticle(item.id)}
                    style={[
                      styles.articleCardFavoriteButton,
                      {
                        backgroundColor: isFavorite
                          ? isDarkTheme ? '#4C1D2D' : '#FFF1F2'
                          : isDarkTheme ? '#1E293B' : '#F8FAFC',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.articleCardFavoriteIcon,
                        { color: isFavorite ? '#E11D48' : isDarkTheme ? '#CBD5E1' : '#64748B' },
                      ]}
                    >
                      {isFavorite ? '♥' : '♡'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            }}
          />
        </View>
      )}
      {activeTab === 'library' && (
        <View style={styles.tabContent}>
          <ExamCalendarHub
            targets={targetItems}
            examSchedules={examSchedules}
            referenceBooks={referenceBooks}
            isDarkTheme={isDarkTheme}
            onOpenScheduleTab={() => setActiveTab('mypage')}
          />
        </View>
      )}
      {activeTab === 'study' && (
        <View style={styles.tabContent}>
          <View style={styles.studyTabSwitcher}>
            <View
              accessibilityRole="tablist"
              style={[
                styles.articleListSegments,
                styles.studySegments,
                { backgroundColor: isDarkTheme ? '#1E293B' : '#E8EDF1' },
              ]}
            >
              {([
                { value: 'math', label: '数学' },
                { value: 'toeic', label: 'TOEIC' },
                { value: 'interview', label: '面接' },
                { value: 'essay', label: '小論文' },
              ] as const).map((segment) => {
                const isSelected = studySubtab === segment.value;
                return (
                  <TouchableOpacity
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isSelected }}
                    key={segment.value}
                    onPress={() => setStudySubtab(segment.value)}
                    style={[
                      styles.articleListSegment,
                      isSelected && styles.articleListSegmentActive,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[
                        styles.articleListSegmentText,
                        { color: isSelected ? '#FFFFFF' : isDarkTheme ? '#CBD5E1' : '#475569' },
                      ]}
                    >
                      {segment.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
          {studySubtab === 'math' && (
            <View style={styles.studyPane}>
          <View style={styles.mathTabHeader}>
            <View
              style={[
                styles.mathSegment,
                { backgroundColor: isDarkTheme ? '#1E293B' : '#E2E8F0' },
              ]}
            >
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: mathSubtab === 'pastExam' }}
                onPress={() => setMathSubtab('pastExam')}
                style={[
                  styles.mathSegmentButton,
                  mathSubtab === 'pastExam' && {
                    backgroundColor: isDarkTheme ? '#334155' : '#FFFFFF',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.mathSegmentText,
                    mathSubtab === 'pastExam' && { color: isDarkTheme ? '#5EEAD4' : '#0F766E' },
                    isDarkTheme && mathSubtab !== 'pastExam' && { color: '#CBD5E1' },
                  ]}
                >
                  数学過去問
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: mathSubtab === 'videos' }}
                onPress={() => setMathSubtab('videos')}
                style={[
                  styles.mathSegmentButton,
                  mathSubtab === 'videos' && {
                    backgroundColor: isDarkTheme ? '#334155' : '#FFFFFF',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.mathSegmentText,
                    mathSubtab === 'videos' && { color: isDarkTheme ? '#5EEAD4' : '#0F766E' },
                    isDarkTheme && mathSubtab !== 'videos' && { color: '#CBD5E1' },
                  ]}
                >
                  解説動画・サイト
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.mathTabBody}>
            {mathSubtab === 'pastExam' && (
              <MathPastExamSection
                targetUniversities={targetUniversities}
                initialView="courses"
                savedGuidelineCount={savedGuidelinePdfs.length}
              />
            )}
            {mathSubtab === 'videos' && (
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
                {/* ヘッダー行 */}
                

                {/* チャンネルカード一覧 */}
                <View style={{ gap: 14 }}>
                  {MATH_YOUTUBE_CHANNELS.map((ch) => {
                    const isSite = ch.category === 'site';
                    return (
                      <TouchableOpacity
                        key={ch.id}
                        activeOpacity={0.85}
                        onPress={() => {
                          void Linking.openURL(ch.url).catch(() => {
                            Alert.alert('リンクを開けませんでした', 'ページを開けません。');
                          });
                        }}
                        style={{
                          backgroundColor: isDarkTheme ? '#1E293B' : '#FFFFFF',
                          borderRadius: 16,
                          overflow: 'hidden',
                          borderWidth: 1,
                          borderColor: isDarkTheme ? '#334155' : '#E2E8F0',
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: isDarkTheme ? 0.3 : 0.06,
                          shadowRadius: 3,
                          elevation: 2,
                        }}
                      >
                        {/* ビジュアルサムネイルバナー */}
                        <View
                          style={{
                            backgroundColor: isDarkTheme ? ch.bgTintDark : ch.bgTintLight,
                            paddingHorizontal: 16,
                            paddingVertical: 14,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 12,
                            borderBottomWidth: 1,
                            borderBottomColor: isDarkTheme ? '#334155' : '#E2E8F0',
                          }}
                        >
                          <View
                            style={{
                              width: 52,
                              height: 52,
                              borderRadius: 14,
                              backgroundColor: isDarkTheme ? '#0F172A' : '#FFFFFF',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderWidth: 1.5,
                              borderColor: ch.accentColor,
                            }}
                          >
                            {ch.iconSet === 'mci' ? (
                              <MaterialCommunityIcons
                                name={ch.iconName as any}
                                size={26}
                                color={ch.accentColor}
                              />
                            ) : (
                              <Ionicons
                                name={ch.iconName as any}
                                size={26}
                                color={ch.accentColor}
                              />
                            )}
                          </View>

                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                              <View
                                style={{
                                  backgroundColor: isSite ? '#0D9488' : '#DC2626',
                                  paddingHorizontal: 7,
                                  paddingVertical: 2,
                                  borderRadius: 5,
                                }}
                              >
                                <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF' }}>
                                  {isSite ? 'WEBサイト' : 'YouTube'}
                                </Text>
                              </View>
                              <Text
                                style={{
                                  fontSize: 11,
                                  fontWeight: '600',
                                  color: isDarkTheme ? '#CBD5E1' : '#64748B',
                                }}
                                numberOfLines={1}
                              >
                                {ch.domain}
                              </Text>
                            </View>

                            <Text
                              style={{
                                fontSize: 18,
                                fontWeight: '900',
                                color: isDarkTheme ? '#FFFFFF' : '#0F172A',
                                letterSpacing: 0.2,
                              }}
                              numberOfLines={1}
                            >
                              {ch.channelName}
                            </Text>
                          </View>

                          <View
                            style={{
                              backgroundColor: ch.accentColor,
                              paddingHorizontal: 11,
                              paddingVertical: 7,
                              borderRadius: 999,
                            }}
                          >
                            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' }}>
                              開く ↗
                            </Text>
                          </View>
                        </View>

                        {/* 下段：簡潔な概要＆分野タグ */}
                        <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
                          <Text
                            style={{
                              fontSize: 12.5,
                              color: isDarkTheme ? '#CBD5E1' : '#475569',
                              lineHeight: 18,
                              marginBottom: 8,
                            }}
                            numberOfLines={2}
                          >
                            {ch.description}
                          </Text>

                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                            {ch.tags.slice(0, 3).map((tag) => (
                              <View
                                key={tag}
                                style={{
                                  backgroundColor: isDarkTheme ? '#334155' : '#F1F5F9',
                                  paddingHorizontal: 8,
                                  paddingVertical: 3,
                                  borderRadius: 999,
                                }}
                              >
                                <Text
                                  style={{
                                    fontSize: 11,
                                    fontWeight: '700',
                                    color: isDarkTheme ? '#E2E8F0' : '#475569',
                                  }}
                                >
                                  #{tag}
                                </Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      </TouchableOpacity>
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
                    backgroundColor: isDarkTheme ? '#1E3A8A' : '#EFF6FF',
                    borderRadius: 16,
                    padding: 18,
                    borderWidth: 1,
                    borderColor: isDarkTheme ? '#3B82F6' : '#BFDBFE',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: isDarkTheme ? 0.3 : 0.05,
                    shadowRadius: 2,
                    elevation: 2,
                    marginTop: 16,
                    marginBottom: 120,
                  }}
                >
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={{ fontSize: 16, fontWeight: '800', color: isDarkTheme ? '#93C5FD' : '#1E40AF', marginBottom: 4 }}>
                      YouTubeで『大学編入 数学 解説』を検索する ↗
                    </Text>
                    <Text style={{ fontSize: 12.5, color: isDarkTheme ? '#CBD5E1' : '#64748B', lineHeight: 18 }}>
                      YouTubeの検索結果から、さらに多くの編入数学の解説動画や過去問演習を見つけることができます。
                    </Text>
                  </View>
                </TouchableOpacity>

              </ScrollView>
            )}
              </View>
            </View>
          )}
          {studySubtab === 'toeic' && (
        <View style={styles.tabContent}>
          <ScrollView
            contentContainerStyle={styles.toeicContent}
            keyboardShouldPersistTaps="handled"
            style={styles.flexScrollView}
          >
            {(() => {
              const firstUniv = (targetUniversities.find((u) => u && u.trim()) || "").trim();
              const firstIdx = targetUniversities.findIndex((u) => (u || "").trim() === firstUniv);
              const firstSummary = firstUniv && firstIdx >= 0 ? targetUniversitySummaries[firstIdx] : null;
              const benchmarkScore =
                firstSummary && firstSummary.count > 0
                  ? Math.round(firstSummary.average / 5) * 5
                  : firstUniv
                  ? Math.round(getUniversityPriorToeic(firstUniv) / 5) * 5
                  : targetScoreValue || 750;
              const gap = Math.max(0, benchmarkScore - currentScoreValue);
              const hoursPerPoint = benchmarkScore >= 820 ? 3.0 : benchmarkScore >= 730 ? 2.4 : 1.9;
              const totalNeededHours = Math.round(gap * hoursPerPoint);

              const parsedGoal = new Date(`${toeicGoalDate}T23:59:59`);
              const rawDays = !Number.isNaN(parsedGoal.getTime())
                ? Math.ceil((parsedGoal.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                : 90;
              const daysLeft = Math.max(1, rawDays);
              const dailyHours = gap > 0 ? totalNeededHours / daysLeft : 0;
              const dailyMinutes = Math.round(dailyHours * 60);

              const isUrgent = dailyHours >= 2.0;
              const isModerate = dailyHours >= 1.0 && dailyHours < 2.0;
              const badgeColor = gap === 0 ? "#0D9488" : isUrgent ? "#E11D48" : isModerate ? "#D97706" : "#0F766E";
              const innerBoxBg = isDarkTheme ? "#162232" : "#F4F7FA";
              const innerBorderColor = isDarkTheme ? "#263547" : "#E2E8F0";

              const applyPresetMonths = (months: number) => {
                const d = new Date();
                d.setMonth(d.getMonth() + months);
                const iso = d.toISOString().slice(0, 10);
                setToeicGoalDate(iso);
                setToeicGoalDateDraft(iso);
                setIsEditingToeicGoalDate(false);
                void AsyncStorage.setItem('hennyu_toeic_goal_date', iso);
              };

              const saveCustomGoalDate = () => {
                const trimmed = toeicGoalDateDraft.trim().replace(/\//g, '-');
                if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed) && !Number.isNaN(new Date(`${trimmed}T00:00:00`).getTime())) {
                  setToeicGoalDate(trimmed);
                  setToeicGoalDateDraft(trimmed);
                  setIsEditingToeicGoalDate(false);
                  void AsyncStorage.setItem('hennyu_toeic_goal_date', trimmed);
                }
              };

              return (
                <View style={[styles.scoreCard, { marginBottom: 14 }]}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
                      <Ionicons name={gap === 0 ? "checkmark-circle" : "flame"} size={18} color={badgeColor} />
                      <Text style={[styles.scoreCardTitle, { flexShrink: 1 }]} numberOfLines={1}>
                        {firstUniv ? `${firstUniv} 合格ラインとの差` : "目標スコアとのリアル差"}
                      </Text>
                    </View>
                    <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: badgeColor }}>
                      <Text style={{ fontSize: 11, fontWeight: "700", color: "#FFFFFF" }}>
                        {gap === 0 ? "合格圏クリア" : isUrgent ? "今すぐ着手必須" : isModerate ? "毎日コツコツ圏" : "射程圏内"}
                      </Text>
                    </View>
                  </View>

                  {gap > 0 ? (
                    <>
                      <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
                        <View
                          style={{
                            flex: 1,
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: innerBoxBg,
                            borderWidth: 1,
                            borderColor: innerBorderColor,
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "600", color: isDarkTheme ? "#94A3B8" : "#64748B", marginBottom: 4 }}>
                            目安（{benchmarkScore}点）まで
                          </Text>
                          <Text style={{ fontSize: 22, fontWeight: "800", color: isDarkTheme ? "#38BDF8" : "#0F766E" }}>
                            あと {gap}点
                          </Text>
                        </View>

                        <View
                          style={{
                            flex: 1,
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: innerBoxBg,
                            borderWidth: 1,
                            borderColor: innerBorderColor,
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "600", color: isDarkTheme ? "#94A3B8" : "#64748B", marginBottom: 4 }}>
                            必要勉強時間の目安
                          </Text>
                          <Text style={{ fontSize: 22, fontWeight: "800", color: isDarkTheme ? "#F8FAFC" : "#0F172A" }}>
                            約 {totalNeededHours}時間
                          </Text>
                        </View>
                      </View>

                      <View
                        style={{
                          marginTop: 10,
                          paddingVertical: 11,
                          paddingHorizontal: 12,
                          borderRadius: 12,
                          backgroundColor: innerBoxBg,
                          borderWidth: 1,
                          borderColor: innerBorderColor,
                        }}
                      >
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                          <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() => {
                              setToeicGoalDateDraft(toeicGoalDate);
                              setIsEditingToeicGoalDate((prev) => !prev);
                            }}
                            style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                          >
                            <Ionicons name="calendar-outline" size={14} color={isDarkTheme ? "#94A3B8" : "#475569"} />
                            <Text style={{ fontSize: 12, fontWeight: "700", color: isDarkTheme ? "#CBD5E1" : "#334155" }}>
                              目標日まであと {daysLeft}日
                            </Text>
                            <Text style={{ fontSize: 11, fontWeight: "700", color: isDarkTheme ? "#38BDF8" : "#0F766E", marginLeft: 2 }}>
                              [変更]
                            </Text>
                          </TouchableOpacity>

                          <Text style={{ fontSize: 13, fontWeight: "800", color: isDarkTheme ? "#38BDF8" : "#0F766E" }}>
                            1日 約{dailyHours.toFixed(1)}時間（{dailyMinutes}分）
                          </Text>
                        </View>

                        <Text style={{ fontSize: 11, color: isDarkTheme ? "#94A3B8" : "#64748B", marginTop: 4 }}>
                          設定中の達成目標日：{toeicGoalDate.replace(/-/g, '/')}
                        </Text>

                        {isEditingToeicGoalDate && (
                          <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: innerBorderColor }}>
                            <Text style={{ fontSize: 11, fontWeight: "700", color: isDarkTheme ? "#CBD5E1" : "#475569", marginBottom: 6 }}>
                              目標日を選択または入力（例: 2027-03-15）
                            </Text>
                            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                              {[
                                { label: "+1ヶ月後", months: 1 },
                                { label: "+2ヶ月後", months: 2 },
                                { label: "+3ヶ月後", months: 3 },
                                { label: "+6ヶ月後", months: 6 },
                              ].map((preset) => (
                                <TouchableOpacity
                                  key={preset.months}
                                  onPress={() => applyPresetMonths(preset.months)}
                                  style={{
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 8,
                                    backgroundColor: isDarkTheme ? "#223246" : "#E2E8F0",
                                  }}
                                >
                                  <Text style={{ fontSize: 11, fontWeight: "700", color: isDarkTheme ? "#F8FAFC" : "#1E293B" }}>
                                    {preset.label}
                                  </Text>
                                </TouchableOpacity>
                              ))}
                            </View>
                            <View style={{ flexDirection: "row", gap: 8 }}>
                              <TextInput
                                value={toeicGoalDateDraft}
                                onChangeText={setToeicGoalDateDraft}
                                placeholder="YYYY-MM-DD"
                                placeholderTextColor={isDarkTheme ? "#64748B" : "#94A3B8"}
                                style={{
                                  flex: 1,
                                  height: 36,
                                  paddingHorizontal: 10,
                                  borderRadius: 8,
                                  borderWidth: 1,
                                  borderColor: innerBorderColor,
                                  backgroundColor: isDarkTheme ? "#0F172A" : "#FFFFFF",
                                  color: isDarkTheme ? "#F8FAFC" : "#0F172A",
                                  fontSize: 13,
                                  fontWeight: "600",
                                }}
                              />
                              <TouchableOpacity
                                onPress={saveCustomGoalDate}
                                style={{
                                  paddingHorizontal: 14,
                                  height: 36,
                                  borderRadius: 8,
                                  backgroundColor: "#2C6E6B",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                              >
                                <Text style={{ fontSize: 12, fontWeight: "700", color: "#FFFFFF" }}>決定</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        )}
                      </View>
                    </>
                  ) : (
                    <Text style={{ marginTop: 12, fontSize: 13, fontWeight: "700", color: isDarkTheme ? "#34D399" : "#059669", lineHeight: 20 }}>
                      現在 {currentScoreValue}点 で目安ライン（{benchmarkScore}点）に到達しています。数学・専門科目の過去問演習に時間を全振りできます！
                    </Text>
                  )}
                </View>
              );
            })()}

            <View style={[styles.scoreCard, { marginBottom: 14 }]}>
              <Text style={styles.scoreCardTitle}>スコアトラッカー</Text>
              <View style={styles.scoreFields}>
                <View style={styles.scoreField}>
                  <Text style={styles.scoreFieldLabel}>現在ベストスコア</Text>
                  <View style={styles.scoreInputBox}>
                    <TextInput
                      accessibilityLabel="現在のTOEICスコア"
                      keyboardType="number-pad"
                      maxLength={3}
                      onChangeText={(value) => {
                        setCurrentBestScore(value.replace(/\D/g, ''));
                        setAnalysisResults(null);
                        setIsAnalyzing(false);
                      }}
                      style={styles.scoreInput}
                      value={currentBestScore}
                    />
                    <Text style={styles.scoreUnit}>点</Text>
                  </View>
                </View>
                <Text accessibilityElementsHidden style={styles.scoreTransition}>→</Text>
                <View style={styles.scoreField}>
                  <Text style={styles.scoreFieldLabel}>目標スコア</Text>
                  <View style={styles.scoreInputBox}>
                    <TextInput
                      accessibilityLabel="目標スコア"
                      keyboardType="number-pad"
                      maxLength={3}
                      onChangeText={(value) => setTargetScore(value.replace(/\D/g, ''))}
                      style={styles.scoreInput}
                      value={targetScore}
                    />
                    <Text style={styles.scoreUnit}>点</Text>
                  </View>
                </View>
              </View>
              <View style={styles.progressHeading}>
                <Text style={styles.progressLabel}>目標達成率</Text>
                <Text style={styles.progressValue}>{Math.round(achievementRate)}%</Text>
              </View>
              <View
                accessibilityLabel={`目標達成率 ${Math.round(achievementRate)}%`}
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: 100, now: Math.round(achievementRate) }}
                style={styles.progressTrack}
              >
                <View
                  style={[
                    styles.progressFill,
                    { width: `${achievementRate}%` as const },
                  ]}
                />
              </View>
              <Text style={styles.progressCaption}>
                {currentScoreValue} / {targetScoreValue || '—'} 点
              </Text>
              </View>

            <View style={styles.scoreCard}>
              <Text style={styles.scoreCardTitle}>志望校別 必要TOEICスコア分析</Text>
              <View style={[styles.universityScoreBox, { marginTop: 0 }]}>
                <Text style={styles.universityScoreLabel}>マイページで設定した志望校</Text>
                {targetUniversities.some((university) => university.trim()) ? (
                  <View style={styles.toeicPreferenceList}>
                    {targetUniversities.map((university, index) => {
                      const normalizedUniversity = university.trim();
                      if (!normalizedUniversity) {
                        return null;
                      }

                      const summary = targetUniversitySummaries[index];
                      return (
                        <View key={`${index}-${normalizedUniversity}`} style={styles.toeicPreferenceRow}>
                          <Text style={styles.toeicPreferenceRank}>第{index + 1}希望</Text>
                          <View style={styles.toeicPreferenceInfo}>
                            <Text style={styles.toeicPreferenceName}>{normalizedUniversity}</Text>
                            <Text style={styles.toeicPreferenceDetail}>
                              合格者体験記 {summary.articleCount}件
                              {summary.count > 0
                                ? `・TOEIC平均 ${summary.average}点（直近3年・${summary.count}件）`
                                : '・直近3年のスコア記載データなし'}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <>
                    <Text style={styles.universityScoreMessage}>
                      マイページで志望校を追加すると、大学別にTOEICスコアを分析できます。
                    </Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => setActiveTab('mypage')}
                      style={styles.averageScoreButton}
                    >
                      <Text style={styles.averageScoreButtonText}>志望校を設定する</Text>
                    </TouchableOpacity>
                  </>
                )}
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{
                    disabled: isAnalyzing || !targetUniversities.some((university) => university.trim()),
                  }}
                  disabled={isAnalyzing || !targetUniversities.some((university) => university.trim())}
                  onPress={runAiAnalysis}
                  style={[
                    styles.aiAnalysisButton,
                    (isAnalyzing || !targetUniversities.some((university) => university.trim())) &&
                      styles.aiAnalysisButtonDisabled,
                  ]}
                >
                  {isAnalyzing ? (
                    <>
                      <ActivityIndicator color="#FFFFFF" size="small" />
                      <Text style={styles.aiAnalysisButtonText}>AI分析中...</Text>
                    </>
                  ) : (
                    <Text style={styles.aiAnalysisButtonText}>
                      AIで志望校別の必要TOEICスコアを分析する
                    </Text>
                  )}
                </TouchableOpacity>
                {analysisResults && analysisResults.length > 0 && (
                  <View style={styles.aiAnalysisResults}>
                    <View style={styles.aiAnalysisSummary}>
                      <Text style={styles.aiAnalysisSummaryTitle}>志望校別 AI分析結果</Text>
                      <Text style={styles.aiAnalysisSummaryText}>
                        {analysisResults[0].average !== null
                          ? `第${analysisResults[0].preference}希望の${analysisResults[0].university}は合格者平均${roundToeic5(analysisResults[0].average)}点（有効合格データ・厳格検証済）です。`
                          : `第${analysisResults[0].preference}希望の${analysisResults[0].university}は、直近3年のスコア記載データがないため大学群の傾向で推定しました。`}
                        {currentScoreValue < analysisResults[0].safetyTarget
                          ? ` 現在の${currentScoreValue}点から安全圏目安まであと ${Math.max(0, roundTo5(Math.max(0, roundTo5(analysisResults[0].safetyTarget - currentScoreValue))))} 点です。`
                          : ' 現在のスコアは第1希望の安全圏目安を超えています。'}
                        {' '}全{analysisResults.length}校をカバーする最終目標は
                        {roundToeic5(recommendedOverallTarget)}点がおすすめです。
                      </Text>
                    </View>
                    {analysisResults.map((analysis) => (
                      <TargetScoreAnalysisCard
                        analysis={analysis}
                        currentScore={currentScoreValue}
                        key={`${analysis.preference}-${analysis.university}`}
                      />
                    ))}
                    <Text style={styles.aiAnalysisDisclaimer}>
                      体験記の記載データおよび大学群の傾向に基づく目安です。最新の募集要項も確認してください。
                    </Text>
                  </View>
                )}
              </View>
            </View>
            <View style={styles.toeicVideoSection}>
              <View style={styles.toeicVideoHeading}>
                <Text style={styles.sectionTitle}>🎬 YouTube おすすめ TOEIC 勉強法</Text>
                <Text style={styles.toeicVideoCount}>{toeicVideoList.length}本</Text>
              </View>
              {toeicVideoList.length > 0 ? (
                toeicVideoList.map((video) => (
                  <TouchableOpacity
                    accessibilityLabel={`${video.title}をYouTubeで視聴`}
                    accessibilityRole="button"
                    key={video.youtubeUrl}
                    onPress={() => {
                      void Linking.openURL(video.youtubeUrl).catch(() => {
                        Alert.alert('動画を開けませんでした', 'YouTubeアプリまたはブラウザでURLを開けません。');
                      });
                    }}
                    style={styles.toeicVideoCard}
                  >
                    <View style={styles.toeicVideoThumbnailWrapper}>
                      <Image
                        accessibilityLabel={`${video.title}のサムネイル`}
                        resizeMode="cover"
                        source={{ uri: video.thumbnailUrl }}
                        style={styles.toeicVideoThumbnail}
                      />
                      <View style={styles.toeicVideoPlayBadge}>
                        <Text style={styles.toeicVideoPlayIcon}>▶</Text>
                      </View>
                    </View>
                    <View style={styles.toeicVideoInfo}>
                      <View style={styles.toeicVideoCategoryBadge}>
                        <Text style={styles.toeicVideoCategoryText}>{video.category}</Text>
                      </View>
                      <Text numberOfLines={2} style={styles.toeicVideoTitle}>{video.title}</Text>
                      <Text numberOfLines={1} style={styles.toeicVideoChannel}>{video.channel}</Text>
                      <Text style={styles.toeicVideoTip}>💡 {video.tip}</Text>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.emptyDescription}>おすすめ動画は準備中です。</Text>
              )}
            </View>
          </ScrollView>
        </View>
      )}
      {activeTab === 'bookmarks' && (
        <View style={styles.placeholderScreen}>
          <Text style={styles.placeholderTitle}>お気に入り</Text>
          <Text style={styles.placeholderDescription}>この機能は準備中です。</Text>
        </View>
          )}
          {studySubtab === 'interview' && (
            <InterviewPrepSection isDarkTheme={isDarkTheme} targetUniversities={targetUniversities} />
          )}
          {studySubtab === 'essay' && (
            <EssayPrepSection isDarkTheme={isDarkTheme} targetUniversities={targetUniversities} />
          )}
        </View>
      )}
      {activeTab === 'mypage' && (
        <View style={styles.tabContent}>
          <View style={styles.mypageHeader}>
            <Text style={styles.heading}>マイページ</Text>
          <SyncAccountCard onDataRestored={() => setSyncRevision((prev) => prev + 1)} />
            
          </View>
          <ScrollView
            contentContainerStyle={styles.mypageContent}
            keyboardShouldPersistTaps="handled"
            style={styles.flexScrollView}
          >
            <View style={styles.mypageCard}>
        <View style={styles.preferenceSectionHeading}>
                <Text style={styles.scoreCardTitle}>志望校</Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  disabled={isLoadingTargetUniversities || isLoadingTargetFaculties}
                  onPress={() => openPreferencePicker(targetUniversities.length)}
                  style={{
                    backgroundColor: '#134E4A',
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: '#0D9488',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>＋ 志望校を追加</Text>
                </TouchableOpacity>
              </View>
              {isLoadingTargetUniversities || isLoadingTargetFaculties ? (
                <ActivityIndicator color="#347A78" style={styles.preferenceLoading} />
              ) : targetUniversities.length === 0 ? (
                <View style={styles.preferenceEmpty}>
                  <Text style={styles.preferenceSectionDescription}>
                    右上の「＋ 志望校を追加」から志望校を登録できます。
                  </Text>
                </View>
              ) : (
                <View style={styles.preferenceSlots}>
                  {targetUniversities.map((university, index) => {
                    const summary = targetUniversitySummaries[index];

                    return (
                      <View key={`${index}-${university}`} style={styles.preferenceSlot}>
                        <View style={styles.preferenceSlotHeader}>
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={`第${index + 1}希望 ${university}を変更`}
                            onPress={() => openPreferencePicker(index, university)}
                            style={styles.preferenceSlotButton}
                          >
                            <View style={styles.preferenceRankBadge}>
                              <Text style={[styles.preferenceRankText, { color: isDarkTheme ? '#FFFFFF' : '#0F766E' }]}>第{index + 1}希望</Text>
                            </View>
                            <Text numberOfLines={1} style={[styles.preferenceSlotUniversity, { color: isDarkTheme ? '#FFFFFF' : '#0F172A' }]}>
                              {university}
                              {targetItems[index]?.faculty ? (
                                <Text style={{ fontSize: 13.5, fontWeight: '600', color: isDarkTheme ? '#FFFFFF' : '#1E293B' }}>
                                  {'  ' + targetItems[index].faculty}
                                </Text>
                              ) : null}
                            </Text>
                          </TouchableOpacity>
                        
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={`${university}を志望校から削除`}
                            onPress={() => removeTargetUniversity(index)}
                            style={styles.preferenceDeleteButton}
                          >
                            <Text style={styles.preferenceDeleteButtonText}>×</Text>
                          </TouchableOpacity>
                      </View>
                                          </View>
                    );
                  })}
                </View>
              )}
                            </View>
            
            <AdmissionJudgePanel targets={targetItems} articles={[]} />
        <ExamSchedulePlanner targets={targetItems} schedules={examSchedules} onSchedulesChange={setExamSchedules} />
<View style={styles.mypageCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={[styles.mypageSectionTitle, isDarkTheme && { color: '#F8FAFC' }]}>募集要項 PDF</Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={openResearchModal}
                  style={{
                    backgroundColor: '#134E4A',
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: '#0D9488',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>検索・保存する ▸</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.mypageCard}>
              <Text style={styles.scoreCardTitle}>学習・閲覧サマリー</Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  setArticleListMode('favorites');
                  setActiveTab('articles');
                }}
                style={styles.summaryRow}
              >
                <Text style={styles.summaryLabel}>お気に入り登録件数</Text>
                <Text style={styles.summaryValue}>{favoriteArticleIds.length}件 ▸</Text>
              </TouchableOpacity>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>全収録体験記</Text>
                <Text style={styles.summaryValue}>{articles.length}件</Text>
              </View>
              <Text style={styles.summaryDetail}>
                ZENPEN {zenpenArticleCount}件  ・  note {noteArticleCount}件  ・  オンライン編入学院 {onlineArticleCount}件 ・ その他 {otherArticles.length}件
              </Text>
            </View>
          </ScrollView>
        </View>
      )}
      <Modal
        animationType="slide"
        onRequestClose={() => setSelectedPreferenceIndex(null)}
        transparent
        visible={selectedPreferenceIndex !== null}
      >
        <View style={styles.universityPickerBackdrop}>
          <View style={styles.universityPickerModal}>
            <View style={styles.universityPickerHeading}>
              <Text style={styles.universityPickerTitle}>
                第{(selectedPreferenceIndex ?? 0) + 1}希望の大学を選択
              </Text>
              <TouchableOpacity
                accessibilityLabel="大学選択を閉じる"
                accessibilityRole="button"
                onPress={() => setSelectedPreferenceIndex(null)}
                style={styles.universityPickerClose}
              >
                <Text style={styles.universityClearButtonText}>×</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.universityInputBox}>
              <TextInput
                accessibilityLabel="大学名を検索または入力"
                onChangeText={setUniversityPickerQuery}
                placeholder="大学名を検索・自由入力"
                placeholderTextColor="#8A94A6"
                returnKeyType="search"
                style={styles.universityInput}
                value={universityPickerQuery}
              />
            </View>
            <View style={styles.universityPickerActions}>
              {selectedPreferenceIndex !== null &&
                selectedPreferenceIndex < targetUniversities.length &&
                targetUniversities[selectedPreferenceIndex].trim() !== '' && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => selectUniversity('')}
                    style={styles.universityPickerClear}
                  >
                    <Text style={styles.universityPickerClearText}>この希望をクリア</Text>
                  </TouchableOpacity>
                )}
              <TouchableOpacity
                accessibilityRole="button"
                disabled={!universityPickerQuery.trim()}
                onPress={() => commitUniversityAndProgram(universityPickerQuery.trim(), '')}
                style={[
                  styles.universityPickerCustom,
                  !universityPickerQuery.trim() && styles.universityPickerCustomDisabled,
                ]}
              >
                <Text style={styles.universityPickerCustomText}>入力した大学名を設定</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.universityPickerLabel}>
              体験記の掲載件数順（{filteredUniversityCandidates.length}校）
            </Text>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={styles.universityPickerList}
            >
              {pendingPickerUniversity ? (
                    <View style={{ paddingBottom: 16 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                        <TouchableOpacity
                          onPress={() => setPendingPickerUniversity('')}
                          style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#F1F5F9', borderRadius: 8 }}
                        >
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#334155' }}>← 大学一覧に戻る</Text>
                        </TouchableOpacity>
                        <Text style={{ fontSize: 15, fontWeight: '800', color: '#0F172A' }}>{pendingPickerUniversity}</Text>
                      </View>

                      <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748B', marginBottom: 8 }}>
                        学部・学科・コースを選択してください（全{getProgramsForUniversity(pendingPickerUniversity).length}件）
                      </Text>

                      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
                        <TextInput
                          value={pendingCustomProgram}
                          onChangeText={setPendingCustomProgram}
                          placeholder="自由入力（例：工学部 応用理工学科）"
                          placeholderTextColor="#94A3B8"
                          style={{
                            flex: 1,
                            borderWidth: 1,
                            borderColor: '#CBD5E1',
                            borderRadius: 10,
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            fontSize: 13,
                            color: '#0F172A',
                            backgroundColor: '#FFFFFF',
                          }}
                        />
                        <TouchableOpacity
                          onPress={() => commitUniversityAndProgram(pendingPickerUniversity, pendingCustomProgram)}
                          style={{
                            backgroundColor: '#1E6F63',
                            paddingHorizontal: 14,
                            borderRadius: 10,
                            justifyContent: 'center',
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>決定</Text>
                        </TouchableOpacity>
                      </View>

                      <TouchableOpacity
                        style={[styles.universityPickerOption, { backgroundColor: '#F8FAFC' }]}
                        onPress={() => commitUniversityAndProgram(pendingPickerUniversity, '')}
                      >
                        <Text style={[styles.universityPickerOptionName, { color: '#475569' }]}>
                          学部・コースを指定せずに登録
                        </Text>
                      </TouchableOpacity>

                      {getProgramsForUniversity(pendingPickerUniversity).map((prog) => (
                        <TouchableOpacity
                          key={prog}
                          style={styles.universityPickerOption}
                          onPress={() => commitUniversityAndProgram(pendingPickerUniversity, prog)}
                        >
                          <Text style={styles.universityPickerOptionName}>{prog}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ) : filteredUniversityCandidates.length > 0 ? (
                filteredUniversityCandidates.map(({ university, count }) => (
                  <TouchableOpacity
                    accessibilityRole="button"
                    key={university}
                    onPress={() => { setPendingPickerUniversity(university); setPendingCustomProgram(""); }}
                    style={styles.universityPickerOption}
                  >
                    <Text style={styles.universityPickerOptionName}>{university}</Text>
                    <Text style={styles.universityPickerOptionCount}>{count}件</Text>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.universityPickerEmpty}>
                  一致する候補がありません。入力した大学名を設定できます。
                </Text>
              )}
                </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="slide"
        onRequestClose={() => setResearchModalVisible(false)}
        visible={researchModalVisible}
      >
        <SafeAreaView edges={['bottom']} style={styles.researchModal}>
          <View
            style={[
              styles.researchModalHeader,
              { paddingTop: Platform.OS === 'ios' ? 52 : 24 },
            ]}
          >
            <View style={styles.researchModalTitleWrap}>
              <Text style={styles.researchModalTitle}>募集要項 ライブラリ</Text>
              <Text style={styles.researchModalSubtitle}>
                公式PDFを検索してアプリ内に保存・管理
              </Text>
            </View>
            <TouchableOpacity
              accessibilityLabel="募集要項リサーチを閉じる"
              accessibilityRole="button"
              onPress={() => setResearchModalVisible(false)}
              style={styles.researchModalClose}
            >
              <Text style={styles.universityClearButtonText}>×</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.researchLibraryTabs}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ selected: researchLibrarySection === 'saved' }}
              onPress={() => {
                setSelectSavedTabAfterLoad(false);
                setResearchLibrarySection('saved');
              }}
              style={[
                styles.researchLibraryTab,
                researchLibrarySection === 'saved' && styles.researchLibraryTabActive,
              ]}
            >
              <Text
                style={[
                  styles.researchLibraryTabText,
                  researchLibrarySection === 'saved' && styles.researchLibraryTabTextActive,
                ]}
              >
                保存済み（{savedGuidelinePdfs.length}件）
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ selected: researchLibrarySection === 'search' }}
              onPress={() => {
                setSelectSavedTabAfterLoad(false);
                setResearchLibrarySection('search');
                setIsSearchPanelOpen(true);
              }}
              style={[
                styles.researchLibraryTab,
                researchLibrarySection === 'search' && styles.researchLibraryTabActive,
              ]}
            >
              <Text
                style={[
                  styles.researchLibraryTabText,
                  researchLibrarySection === 'search' && styles.researchLibraryTabTextActive,
                ]}
              >
                新規検索・追加
              </Text>
            </TouchableOpacity>
          </View>
          {researchLibrarySection === 'search' ? (
            <View style={styles.researchSearchScreen}>
              {isSearchPanelOpen && (
                <View style={styles.researchSearchPanel}>
                  <ScrollView
                    contentContainerStyle={styles.researchUniversityChips}
                    horizontal
                    keyboardShouldPersistTaps="handled"
                    showsHorizontalScrollIndicator={false}
                    style={styles.researchUniversityChipScroll}
                  >
                    {researchQuickUniversities.map((university, index) => (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityState={{ selected: researchUniversity === university }}
                        key={`${university}-${index}`}
                        onPress={() => selectResearchUniversity(university)}
                        style={[
                          styles.researchUniversityChip,
                          researchUniversity === university && styles.researchUniversityChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.researchUniversityChipText,
                            researchUniversity === university && styles.researchUniversityChipTextActive,
                          ]}
                        >
                          {university}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <View style={styles.researchSearchBox}>
                    <TextInput
                      accessibilityLabel="大学名・学部名"
                      onChangeText={setResearchUniversity}
                      placeholder="大学名・学部名（例：東京農工大学 工学部）"
                      placeholderTextColor="#8A94A6"
                      onSubmitEditing={() => startGuidelineSearch()}
                      returnKeyType="search"
                      style={styles.researchSearchInput}
                      value={researchUniversity}
                    />
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => startGuidelineSearch()}
                    style={styles.researchSearchButton}
                  >
                    <Text style={styles.researchSearchButtonText}>🔍 募集要項を検索</Text>
                  </TouchableOpacity>
                </View>
              )}
              {researchError.length > 0 && (
                <Text style={styles.researchError}>{researchError}</Text>
              )}
              <View style={styles.researchWebViewArea}>
                <View style={styles.researchWebViewToolbar}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    disabled={!researchPageUrl}
                    onPress={returnToPreviousResearchPage}
                    style={[
                      styles.researchToolbarButton,
                      !researchPageUrl && styles.researchToolbarButtonDisabled,
                    ]}
                  >
                    <Text style={styles.researchToolbarButtonText}>← 戻る</Text>
                  </TouchableOpacity>
                  {!isSearchPanelOpen && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityState={{ expanded: false }}
                      onPress={() => setIsSearchPanelOpen(true)}
                      style={styles.researchToolbarButton}
                    >
                      <Text style={styles.researchToolbarButtonText}>🔍 検索に戻る</Text>
                    </TouchableOpacity>
                  )}
                </View>
                {researchPageUrl ? (
                  <WebView
                    allowingReadAccessToURL={
                      isLocalGuidelinePage ? Paths.document.uri : undefined
                    }
                    key={researchPageKey}
                    onNavigationStateChange={handleResearchNavigation}
                    onError={() => {
                      setResearchLoading(false);
                      setResearchError('ページを読み込めませんでした。URLを確認してください。');
                    }}
                    onLoadEnd={(event) => {
                      setResearchLoading(false);
                      const loadedUrl = event.nativeEvent.url;
                      if (loadedUrl) {
                        setCurrentWebUrl(loadedUrl);
                        const resolvedUrl = getGuidelineTargetUrl(loadedUrl) ?? loadedUrl;
                        if (getPdfUrl(resolvedUrl)) {
                          setIsSearchPanelOpen(false);
                        }
                      }
                    }}
                    onLoadStart={() => setResearchLoading(true)}
                    onShouldStartLoadWithRequest={handleResearchNavigationRequest}
                    originWhitelist={isLocalGuidelinePage ? ['*'] : undefined}
                    source={{ uri: researchPageUrl }}
                    style={styles.researchWebView}
                  />
                ) : (
                  <View style={styles.researchWebViewPlaceholder}>
                    <Text style={styles.researchWebViewPlaceholderText}>
                      大学を選択し、募集要項を検索してください。
                      {'\n'}検索結果から公式ページまたはPDFを開けます。
                    </Text>
                  </View>
                )}
                {researchLoading && (
                  <View style={styles.researchLoading}>
                    <ActivityIndicator color="#347A78" />
                    <Text style={styles.researchLoadingText}>ページ読み込み中...</Text>
                  </View>
                )}
              </View>
              {canSaveCurrentGuideline && (
                <TouchableOpacity
                  accessibilityRole="button"
                  disabled={isLoadingSavedGuidelines}
                  onPress={beginSavingGuideline}
                  style={[
                    styles.saveGuidelineButton,
                    isLoadingSavedGuidelines && styles.saveGuidelineButtonDisabled,
                  ]}
                >
                  <Text style={styles.saveGuidelineButtonText}>
                    📥 この募集要項PDFをアプリに保存する
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.savedGuidelinesView}>
              <View style={styles.savedGuidelinesHeading}>
                <Text style={styles.savedGuidelinesTitle}>保存済みPDF一覧</Text>
                <Text style={styles.savedGuidelinesCount}>{savedGuidelinePdfs.length}件</Text>
              </View>
              {isLoadingSavedGuidelines ? (
                <View style={styles.savedGuidelinesLoading}>
                  <ActivityIndicator color="#347A78" />
                </View>
              ) : (
                <FlatList
                  columnWrapperStyle={styles.savedGuidelineGridRow}
                  contentContainerStyle={styles.savedGuidelineGrid}
                  data={savedGuidelinePdfs}
                  keyExtractor={(item) => item.id}
                  ListEmptyComponent={(
                    <View style={styles.savedGuidelineEmpty}>
                      <Text style={styles.savedGuidelineEmptyIcon}>📚</Text>
                      <Text style={styles.savedGuidelineEmptyTitle}>保存した募集要項はありません</Text>
                      <Text style={styles.savedGuidelineEmptyText}>
                        「新規検索・追加」から募集要項を検索して保存してください。
                      </Text>
                    </View>
                  )}
                  numColumns={2}
                  renderItem={({ item }) => (
                    <View style={styles.savedGuidelineCard}>
                      <TouchableOpacity
                        accessibilityLabel={`${item.university} ${item.faculty}を開く`}
                        accessibilityRole="button"
                        onPress={() => openSavedGuideline(item)}
                        style={styles.savedGuidelineCardOpen}
                      >
                        <View style={styles.savedGuidelineUniversityBadge}>
                          <Text numberOfLines={2} style={styles.savedGuidelineUniversity}>
                            {item.university}
                          </Text>
                        </View>
                        <Text numberOfLines={2} style={styles.savedGuidelineFaculty}>
                          {item.faculty || '学部・学科未設定'}
                        </Text>
                        <Text style={styles.savedGuidelineDate}>
                          📄 {formatGuidelineSavedDate(item.savedAt)}
                        </Text>
                        {!item.localUri && (
                          <Text style={styles.savedGuidelineLinkOnly}>URL保存</Text>
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityLabel={`${item.university}の保存データを削除`}
                        accessibilityRole="button"
                        onPress={() => deleteSavedGuideline(item)}
                        style={styles.savedGuidelineDeleteButton}
                      >
                        <Text style={styles.savedGuidelineDeleteText}>🗑</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                />
              )}
            </View>
          )}
          {showGuidelineSaveForm && (
            <View style={styles.guidelineSaveOverlay}>
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.guidelineSaveKeyboardAvoiding}
              >
                <View style={styles.guidelineSaveCard}>
                  <Text style={styles.guidelineSaveFormTitle}>募集要項を保存</Text>
                  <Text style={styles.guidelineSaveLabel}>大学名</Text>
                  <TextInput
                    accessibilityLabel="保存する大学名"
                    onChangeText={(value) => {
                      setGuidelineSaveUniversity(value);
                      setGuidelineSaveError('');
                    }}
                    placeholder="大学名"
                    placeholderTextColor="#8A94A6"
                    returnKeyType="next"
                    style={styles.guidelineSaveInput}
                    value={guidelineSaveUniversity}
                  />
                  <Text style={styles.guidelineSaveLabel}>学部・学科名</Text>
                  <TextInput
                    accessibilityLabel="保存する学部・学科名"
                    onChangeText={(value) => {
                      setGuidelineSaveFaculty(value);
                      setGuidelineSaveError('');
                    }}
                    placeholder="例：理工学系、工学部など"
                    placeholderTextColor="#8A94A6"
                    returnKeyType="done"
                    style={styles.guidelineSaveInput}
                    value={guidelineSaveFaculty}
                  />
                  <View style={styles.guidelineFacultyChips}>
                    {commonFaculties.map((faculty) => (
                      <TouchableOpacity
                        accessibilityRole="button"
                        key={faculty}
                        onPress={() => {
                          setGuidelineSaveFaculty(faculty);
                          setGuidelineSaveError('');
                        }}
                        style={[
                          styles.guidelineFacultyChip,
                          guidelineSaveFaculty === faculty && styles.guidelineFacultyChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.guidelineFacultyChipText,
                            guidelineSaveFaculty === faculty && styles.guidelineFacultyChipTextActive,
                          ]}
                        >
                          {faculty}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {guidelineSaveError.length > 0 && (
                    <Text style={styles.guidelineSaveError}>{guidelineSaveError}</Text>
                  )}
                  <View style={styles.guidelineSaveActions}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      disabled={isSavingGuideline}
                      onPress={() => {
                        setShowGuidelineSaveForm(false);
                        setGuidelineSaveError('');
                      }}
                      style={styles.guidelineCancelButton}
                    >
                      <Text style={styles.guidelineCancelButtonText}>キャンセル</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityRole="button"
                      disabled={isSavingGuideline}
                      onPress={() => {
                        setIsSavingGuideline(true);
                        void handleConfirmSave().finally(() => setIsSavingGuideline(false));
                      }}
                      style={[
                        styles.guidelineConfirmButton,
                        isSavingGuideline && styles.researchToolbarButtonDisabled,
                      ]}
                    >
                      <Text style={styles.guidelineConfirmButtonText}>
                        {isSavingGuideline ? '保存中...' : '保存を確定する'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </KeyboardAvoidingView>
            </View>
          )}
        </SafeAreaView>
      </Modal>
      </View>
      <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
    </SafeAreaView>
  );
}

const styles = createAutoDarkStyleSheet({
  studyTabSwitcher: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  studySegments: {
    marginBottom: 0,
    paddingRight: 64,
  },
  studyPane: {
    flex: 1,
  },
  mathTabHeader: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  mathSegment: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    gap: 6,
  },
  mathSegmentButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mathSegmentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  mathTabBody: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#F4F7FA',
  },
  tabContent: {
    flex: 1,
  },
  flexScrollView: {
    flex: 1,
  },
  bottomTabBar: {
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E5EAEE',
    backgroundColor: '#FFFFFF',
  },
  bottomTab: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 1,
    paddingVertical: 5,
  },
  bottomTabIcon: {
    color: '#84919C',
    fontSize: 18,
    lineHeight: 23,
  },
  bottomTabLabel: {
    marginTop: 2,
    color: '#84919C',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  bottomTabSelected: {
    color: '#347A78',
    fontWeight: '700',
  },
  listHeader: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 12,
    backgroundColor: '#F4F7FA',
  },
  libraryHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 0,
    backgroundColor: '#F4F7FA',
  },
  libraryFiltersScroll: {
    flexGrow: 0,
    marginTop: 12,
    marginBottom: 12,
  },
  libraryFilters: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  libraryFilterChip: {
    marginRight: 8,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#DCE4E9',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  libraryFilterChipActive: {
    borderColor: '#347A78',
    backgroundColor: '#347A78',
  },
  libraryFilterText: {
    color: '#667587',
    fontSize: 12,
    fontWeight: '600',
  },
  libraryFilterTextActive: {
    color: '#FFFFFF',
  },
  libraryContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  libraryBookCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  libraryBookCover: {
    width: 88,
    height: 124,
    overflow: 'hidden',
    borderRadius: 6,
  },
  libraryBookImage: {
    width: 88,
    height: 124,
    borderRadius: 6,
    backgroundColor: '#F9FAFB',
  },
  libraryBookFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  libraryBookFallbackIcon: {
    fontSize: 20,
  },
  libraryBookFallbackTitle: {
    marginTop: 4,
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
  },
  libraryBookDetails: {
    flex: 1,
  },
  libraryBookMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  libraryBookBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  librarySubjectBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#EAF4F2',
  },
  librarySubjectBadgeText: {
    color: '#347A78',
    fontSize: 11,
    fontWeight: '700',
  },
  libraryMentionBadge: {
    marginLeft: 5,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
  },
  libraryMentionBadgeText: {
    color: '#4B5563',
    fontSize: 9,
    fontWeight: '600',
  },
  libraryBookLevel: {
    color: '#667587',
    fontSize: 11,
    fontWeight: '600',
  },
  libraryBookTitle: {
    marginTop: 8,
    color: '#111827',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  libraryBookRecommendation: {
    marginTop: 6,
    color: '#4B5563',
    fontSize: 12,
    lineHeight: 18,
  },
  libraryAmazonDomain: {
    marginTop: 6,
    color: '#6B7280',
    fontSize: 11,
  },
  libraryAmazonButton: {
    alignItems: 'center',
    marginTop: 8,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#111827',
  },
  libraryAmazonButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  librarySearchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingVertical: 3,
  },
  librarySearchButtonText: {
    color: '#347A78',
    fontSize: 11,
    fontWeight: '700',
  },
  eyebrow: {
    color: '#347A78',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  heading: {
    marginTop: 6,
    color: '#172B3A',
    fontSize: 30,
    fontWeight: '800',
  },
  description: {
    marginTop: 5,
    color: '#667587',
    fontSize: 14,
  },
  searchBox: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E1E7EC',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  searchIcon: {
    marginRight: 9,
    color: '#347A78',
    fontSize: 24,
    lineHeight: 28,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    color: '#172B3A',
    fontSize: 15,
  },
  sourceFilters: {
    flexGrow: 0,
    marginTop: 12,
  },
  sourceFiltersContent: {
    flexDirection: 'row',
  },
  sourceFilterChip: {
    marginRight: 8,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#DCE4E9',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  sourceFilterChipActive: {
    borderColor: '#347A78',
    backgroundColor: '#347A78',
  },
  sourceFilterText: {
    color: '#667587',
    fontSize: 12,
    fontWeight: '600',
  },
  sourceFilterTextActive: {
    color: '#FFFFFF',
  },
  clearButton: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  clearButtonText: {
    color: '#667587',
    fontSize: 22,
  },
  resultCount: {
    marginTop: 13,
    color: '#667587',
    fontSize: 12,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  articleCard: {
    
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E8EDF1',
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  universityName: {
    width: '100%',
    color: '#172B3A',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
    textAlign: 'center',
  },
  titlePanel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 24,
  },
  titleContent: {
    flex: 1,
    gap: 6,
    gap: 2,
    justifyContent: 'center',
  },
  yearBadge: {
    alignSelf: 'flex-start',
    marginBottom: 2,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1,
    borderRadius: 999,
  },
  yearBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardTitle: {
    color: '#263849',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
  },
  sourceBadge: {
    alignSelf: 'flex-start',
    marginTop: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  zenpenSourceBadge: {
    backgroundColor: '#EAF4F2',
  },
  noteSourceBadge: {
    backgroundColor: '#F2EDFA',
  },
  onlineHennyuSourceBadge: {
    backgroundColor: '#E0F2FE',
  },
  sourceBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  zenpenSourceBadgeText: {
    color: '#347A78',
  },
  noteSourceBadgeText: {
    color: '#7652A3',
  },
  onlineHennyuSourceBadgeText: {
    color: '#0369A1',
  },
  cardArrow: {
    marginLeft: 5,
    color: '#94A2AE',
    fontSize: 25,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 56,
  },
  emptyTitle: {
    color: '#263849',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyDescription: {
    marginTop: 7,
    color: '#7B8794',
    fontSize: 13,
  },
  articleHeader: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EAEE',
    backgroundColor: '#FFFFFF',
  },
  articleHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 5,
  },
  backButtonText: {
    color: '#347A78',
    fontSize: 15,
    fontWeight: '700',
  },
  openOriginalArticleButton: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#E8F1FF',
  },
  openOriginalArticleButtonText: {
    color: '#285EA8',
    fontSize: 11,
    fontWeight: '700',
  },
  articleHeaderTitle: {
    marginTop: 7,
    color: '#172B3A',
    fontSize: 17,
    fontWeight: '700',
  },
  webView: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  articleContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
  },
  articleBody: {
    color: '#263849',
    fontSize: 15,
    lineHeight: 25,
  },
  toeicHeader: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 16,
    backgroundColor: '#F4F7FA',
  },
  toeicContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  scoreCard: {
    padding: 18,
    borderWidth: 1,
    borderColor: '#E4EBEF',
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  scoreCardTitle: {
    color: '#172B3A',
    fontSize: 17,
    fontWeight: '700',
  },
  scoreFields: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  scoreField: {
    flex: 1,
    minWidth: 0,
  },
  scoreFieldLabel: {
    marginBottom: 6,
    color: '#667587',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  scoreTransition: {
    width: 24,
    marginHorizontal: 5,
    marginTop: 18,
    color: '#347A78',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  scoreInputBox: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    borderWidth: 1,
    borderColor: '#D5E2E4',
    borderRadius: 13,
    backgroundColor: '#F8FAFC',
  },
  scoreInput: {
    flex: 1,
    paddingVertical: 0,
    color: '#172B3A',
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
  },
  scoreUnit: {
    color: '#7B8794',
    fontSize: 11,
  },
  universityScoreBox: {
    marginTop: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#D8EAE5',
    borderRadius: 13,
    backgroundColor: '#F3FAF7',
  },
  universityScoreLabel: {
    color: '#526A67',
    fontSize: 11,
    fontWeight: '600',
  },
  universityScoreValue: {
    marginTop: 3,
    color: '#246D61',
    fontSize: 20,
    fontWeight: '800',
  },
  universityScoreDetail: {
    color: '#617572',
    fontSize: 11,
    fontWeight: '500',
  },
  universityScoreMessage: {
    color: '#526A67',
    fontSize: 12,
    lineHeight: 18,
  },
  toeicPreferenceList: {
    marginTop: 8,
  },
  toeicPreferenceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#DDEBE7',
  },
  toeicPreferenceRank: {
    width: 52,
    color: '#347A78',
    fontSize: 10,
    fontWeight: '700',
  },
  toeicPreferenceInfo: {
    flex: 1,
  },
  toeicPreferenceName: {
    color: '#263849',
    fontSize: 12,
    fontWeight: '700',
  },
  toeicPreferenceDetail: {
    marginTop: 2,
    color: '#617572',
    fontSize: 10,
    lineHeight: 15,
  },
  aiAnalysisButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#347A78',
  },
  aiAnalysisButtonDisabled: {
    opacity: 0.55,
  },
  aiAnalysisButtonText: {
    marginLeft: 8,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  aiAnalysisResults: {
    marginTop: 12,
  },
  aiAnalysisSummary: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#E8F3F0',
  },
  aiAnalysisSummaryTitle: {
    color: '#246D61',
    fontSize: 13,
    fontWeight: '800',
  },
  aiAnalysisSummaryText: {
    marginTop: 5,
    color: '#3F5E58',
    fontSize: 11,
    lineHeight: 17,
  },
  targetAnalysisCard: {
    marginTop: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E1E8EB',
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
  },
  targetAnalysisHeading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  preferenceRankBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#EAF4F2',
  },
  preferenceRankText: {
    color: '#347A78',
    fontSize: 10,
    fontWeight: '700',
  },
  targetAnalysisUniversity: {
    flex: 1,
    marginLeft: 8,
    color: '#172B3A',
    fontSize: 14,
    fontWeight: '700',
  },
  targetAnalysisRange: {
    marginTop: 9,
    color: '#172B3A',
    fontSize: 13,
    fontWeight: '800',
  },
  targetAnalysisStats: {
    marginTop: 5,
    color: '#667587',
    fontSize: 10,
    lineHeight: 16,
  },
  targetAnalysisProgressHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginTop: 5,
  },
  targetAnalysisStatusBadge: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#FFF3E8',
  },
  targetAnalysisStatusBadgeComplete: {
    backgroundColor: '#E7F5EE',
  },
  targetAnalysisStatusText: {
    color: '#B45309',
    fontSize: 10,
    fontWeight: '700',
  },
  targetAnalysisStatusTextComplete: {
    color: '#047857',
  },
  targetAnalysisProgressTrack: {
    height: 7,
    overflow: 'hidden',
    marginTop: 7,
    borderRadius: 999,
    backgroundColor: '#E9EFF1',
  },
  targetAnalysisProgressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#4C9A8F',
  },
  targetAnalysisComment: {
    marginTop: 8,
    color: '#526A67',
    fontSize: 11,
    lineHeight: 17,
  },
  aiAnalysisDisclaimer: {
    marginTop: 8,
    color: '#7B8794',
    fontSize: 10,
    lineHeight: 15,
  },
  averageScoreButton: {
    alignSelf: 'flex-start',
    marginTop: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#E1F0EA',
  },
  averageScoreButtonText: {
    color: '#246D61',
    fontSize: 11,
    fontWeight: '700',
  },
  progressHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  progressLabel: {
    color: '#667587',
    fontSize: 12,
    fontWeight: '600',
  },
  progressValue: {
    color: '#347A78',
    fontSize: 15,
    fontWeight: '800',
  },
  progressTrack: {
    height: 9,
    overflow: 'hidden',
    marginTop: 8,
    borderRadius: 999,
    backgroundColor: '#E9EFF1',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#4C9A8F',
  },
  progressCaption: {
    marginTop: 7,
    color: '#7B8794',
    fontSize: 11,
    textAlign: 'right',
  },
  toeicVideoSection: {
    marginTop: 26,
  },
  toeicVideoHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#172B3A',
    fontSize: 18,
    fontWeight: '800',
  },
  toeicVideoCount: {
    color: '#7B8794',
    fontSize: 12,
    fontWeight: '600',
  },
  toeicVideoCard: {
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E4EBEF',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  toeicVideoThumbnailWrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    backgroundColor: '#E9EFF1',
  },
  toeicVideoThumbnail: {
    width: '100%',
    height: '100%',
  },
  toeicVideoPlayBadge: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 48,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -17,
    marginLeft: -24,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
  },
  toeicVideoPlayIcon: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  toeicVideoInfo: {
    padding: 13,
  },
  toeicVideoCategoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#EAF4F2',
  },
  toeicVideoCategoryText: {
    color: '#246D61',
    fontSize: 10,
    fontWeight: '700',
  },
  toeicVideoTitle: {
    marginTop: 8,
    color: '#172B3A',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
  },
  toeicVideoChannel: {
    marginTop: 4,
    color: '#7B8794',
    fontSize: 11,
  },
  toeicVideoTip: {
    marginTop: 8,
    color: '#526A67',
    fontSize: 11,
    lineHeight: 17,
  },
  placeholderScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  placeholderTitle: {
    color: '#172B3A',
    fontSize: 22,
    fontWeight: '800',
  },
  placeholderDescription: {
    marginTop: 8,
    color: '#7B8794',
    fontSize: 14,
  },
  mypageHeader: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 16,
  },
  mypageContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  mypageCard: {
    marginBottom: 14,
    padding: 17,
    borderWidth: 1,
    borderColor: '#E4EBEF',
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  preferenceSectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  preferenceAddButton: {
    minHeight: 30,
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: '#EAF4F2',
  },
  preferenceAddButtonText: {
    color: '#347A78',
    fontSize: 10,
    fontWeight: '700',
  },
  preferenceLoading: {
    marginTop: 16,
  },
  preferenceSectionDescription: {
    marginTop: 4,
    color: '#667587',
    fontSize: 10,
    lineHeight: 14,
  },
  preferenceEmpty: {
    marginTop: 10,
  },
  preferenceSlots: {
    marginTop: 6,
  },
  preferenceSlot: {
    marginTop: 6,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#E4EBEF',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  preferenceSlotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  preferenceSlotButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 8,
  },
  preferenceSlotUniversity: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  preferenceDeleteButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
  },
  preferenceDeleteButtonText: {
    color: '#667587',
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '500',
  },
  preferenceSlotPreview: {
    marginTop: 3,
    color: '#667587',
    fontSize: 10,
    lineHeight: 14,
  },
  universityPickerBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(23, 43, 58, 0.45)',
  },
  universityPickerModal: {
    maxHeight: '85%',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 28,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  universityPickerHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  universityPickerTitle: {
    color: '#172B3A',
    fontSize: 17,
    fontWeight: '800',
  },
  universityPickerClose: {
    paddingHorizontal: 6,
  },
  universityInputBox: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#DCE4E9',
    borderRadius: 11,
    backgroundColor: '#F9FBFC',
  },
  universityInput: {
    flex: 1,
    paddingVertical: 0,
    color: '#172B3A',
    fontSize: 15,
  },
  universityClearButton: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  universityClearButtonText: {
    color: '#667587',
    fontSize: 21,
  },
  universityPickerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  universityPickerClear: {
    paddingVertical: 8,
    paddingRight: 10,
  },
  universityPickerClearText: {
    color: '#B42318',
    fontSize: 11,
    fontWeight: '700',
  },
  universityPickerCustom: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: '#EAF4F2',
  },
  universityPickerCustomDisabled: {
    opacity: 0.5,
  },
  universityPickerCustomText: {
    color: '#347A78',
    fontSize: 11,
    fontWeight: '700',
  },
  universityPickerLabel: {
    marginTop: 16,
    marginBottom: 6,
    color: '#667587',
    fontSize: 11,
    fontWeight: '700',
  },
  universityPickerList: {
    maxHeight: 400,
  },
  universityPickerOption: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#EDF1F3',
  },
  universityPickerOptionName: {
    flex: 1,
    color: '#263849',
    fontSize: 13,
  },
  universityPickerOptionCount: {
    marginLeft: 10,
    color: '#7B8794',
    fontSize: 11,
  },
  universityPickerEmpty: {
    paddingVertical: 20,
    color: '#7B8794',
    fontSize: 12,
    textAlign: 'center',
  },
  researchOpenButton: {
    alignItems: 'center',
    marginBottom: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: '#347A78',
  },
  researchOpenButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  researchModal: {
    flex: 1,
    backgroundColor: '#F4F7FA',
  },
  researchModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  researchModalTitleWrap: {
    flex: 1,
  },
  researchModalTitle: {
    color: '#172B3A',
    fontSize: 18,
    fontWeight: '800',
  },
  researchModalSubtitle: {
    marginTop: 2,
    color: '#667587',
    fontSize: 10,
  },
  researchModalClose: {
    paddingHorizontal: 7,
  },
  researchLibraryTabs: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EAEE',
    backgroundColor: '#FFFFFF',
  },
  researchLibraryTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    marginHorizontal: 3,
    paddingHorizontal: 6,
    borderRadius: 9,
    backgroundColor: '#F4F7FA',
  },
  researchLibraryTabActive: {
    backgroundColor: '#E5F3F0',
  },
  researchLibraryTabText: {
    color: '#667587',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  researchLibraryTabTextActive: {
    color: '#246D61',
    fontWeight: '800',
  },
  researchSearchScreen: {
    flex: 1,
  },
  researchSearchPanel: {
    flexShrink: 0,
  },
  researchUniversityChips: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  researchUniversityChipScroll: {
    flexGrow: 0,
    marginTop: 10,
    marginBottom: 10,
  },
  researchUniversityChip: {
    marginRight: 7,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#DCE4E9',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  researchUniversityChipActive: {
    borderColor: '#347A78',
    backgroundColor: '#347A78',
  },
  researchUniversityChipText: {
    color: '#667587',
    fontSize: 11,
    fontWeight: '600',
  },
  researchUniversityChipTextActive: {
    color: '#FFFFFF',
  },
  researchSearchBox: {
    height: 46,
    justifyContent: 'center',
    marginHorizontal: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#DCE4E9',
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
  },
  researchSearchInput: {
    color: '#172B3A',
    fontSize: 13,
  },
  researchSearchButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    marginHorizontal: 14,
    marginTop: 8,
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: '#347A78',
  },
  researchSearchButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  researchError: {
    marginHorizontal: 14,
    marginTop: 6,
    color: '#B42318',
    fontSize: 11,
  },
  researchWebViewArea: {
    flex: 1,
    minHeight: 460,
    overflow: 'hidden',
    marginHorizontal: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#DCE4E9',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  researchWebViewToolbar: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EAEE',
    backgroundColor: '#FFFFFF',
  },
  researchToolbarButton: {
    paddingHorizontal: 7,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#EAF4F2',
  },
  researchToolbarButtonDisabled: {
    opacity: 0.45,
  },
  researchToolbarButtonText: {
    color: '#347A78',
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
  },
  researchWebView: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  researchWebViewPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  researchWebViewPlaceholderText: {
    color: '#7B8794',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  researchLoading: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  researchLoadingText: {
    marginLeft: 6,
    color: '#347A78',
    fontSize: 10,
    fontWeight: '600',
  },
  saveGuidelineButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginHorizontal: 14,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: '#167A62',
  },
  saveGuidelineButtonDisabled: {
    opacity: 0.45,
  },
  saveGuidelineButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  guidelineSaveOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
  },
  guidelineSaveKeyboardAvoiding: {
    flex: 1,
    justifyContent: 'center',
  },
  guidelineSaveCard: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: '#CFE4DE',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  guidelineSaveFormTitle: {
    marginBottom: 14,
    color: '#172B3A',
    fontSize: 18,
    fontWeight: '800',
  },
  guidelineSaveLabel: {
    marginTop: 5,
    color: '#526A67',
    fontSize: 11,
    fontWeight: '700',
  },
  guidelineSaveInput: {
    minHeight: 42,
    marginTop: 5,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: '#DCE4E9',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    color: '#263849',
    fontSize: 12,
  },
  guidelineFacultyChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  guidelineFacultyChip: {
    marginRight: 6,
    marginBottom: 6,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#DCE4E9',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  guidelineFacultyChipActive: {
    borderColor: '#246D61',
    backgroundColor: '#E5F3F0',
  },
  guidelineFacultyChipText: {
    color: '#526A67',
    fontSize: 10,
    fontWeight: '600',
  },
  guidelineFacultyChipTextActive: {
    color: '#246D61',
    fontWeight: '800',
  },
  guidelineSaveActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  guidelineCancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    marginRight: 7,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  guidelineCancelButtonText: {
    color: '#526A67',
    fontSize: 11,
    fontWeight: '700',
  },
  guidelineConfirmButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    marginLeft: 7,
    borderRadius: 8,
    backgroundColor: '#167A62',
  },
  guidelineConfirmButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  guidelineSaveError: {
    marginTop: 2,
    color: '#B42318',
    fontSize: 11,
  },
  savedGuidelinesView: {
    flex: 1,
  },
  savedGuidelinesHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 15,
    paddingBottom: 10,
  },
  savedGuidelinesTitle: {
    color: '#172B3A',
    fontSize: 16,
    fontWeight: '800',
  },
  savedGuidelinesCount: {
    color: '#667587',
    fontSize: 12,
    fontWeight: '700',
  },
  savedGuidelinesLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedGuidelineGrid: {
    flexGrow: 1,
    paddingHorizontal: 12,
    paddingBottom: 18,
  },
  savedGuidelineGridRow: {
    justifyContent: 'space-between',
  },
  savedGuidelineCard: {
    width: '48%',
    minHeight: 154,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#DCE4E9',
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
  },
  savedGuidelineCardOpen: {
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 30,
    paddingBottom: 10,
  },
  savedGuidelineUniversityBadge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: '#EAF4F2',
  },
  savedGuidelineUniversity: {
    color: '#174E47',
    fontSize: 12,
    fontWeight: '800',
  },
  savedGuidelineFaculty: {
    marginTop: 10,
    color: '#246D61',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
  },
  savedGuidelineDate: {
    marginTop: 10,
    color: '#667587',
    fontSize: 9,
  },
  savedGuidelineLinkOnly: {
    alignSelf: 'flex-start',
    marginTop: 7,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
    backgroundColor: '#FFF7ED',
    color: '#9A3412',
    fontSize: 9,
    fontWeight: '700',
  },
  savedGuidelineDeleteButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
  },
  savedGuidelineDeleteText: {
    fontSize: 13,
  },
  savedGuidelineEmpty: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 70,
  },
  savedGuidelineEmptyIcon: {
    fontSize: 32,
  },
  savedGuidelineEmptyTitle: {
    marginTop: 12,
    color: '#263849',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  savedGuidelineEmptyText: {
    marginTop: 7,
    color: '#667587',
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  summaryLabel: {
    color: '#667587',
    fontSize: 13,
  },
  summaryValue: {
    color: '#172B3A',
    fontSize: 16,
    fontWeight: '800',
  },
  summaryDivider: {
    height: 1,
    marginTop: 13,
    backgroundColor: '#EDF1F3',
  },
  summaryDetail: {
    marginTop: 5,
    color: '#7B8794',
    fontSize: 11,
    textAlign: 'right',
  },

  articleListSegments: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    gap: 6,
    marginBottom: 12,
  },
  articleListSegment: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  articleListSegmentActive: {
    backgroundColor: '#0F766E',
  },
  articleListSegmentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  titlePanel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 28,
  },
  titleContent: {
    flex: 1,
    gap: 6,
  },
  homeCountdownSchool: {
    flex: 1,
    paddingRight: 10,
  },
  homeCountdownNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  homeCountdownRankBadge: {
    backgroundColor: '#E6F4F1',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
    overflow: 'hidden',
  },
  homeCountdownUniversity: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  homeCountdownMeta: {
    fontSize: 12,
    color: '#64748B',
  },
  homeCountdownDaysColumn: {
    alignItems: 'flex-end',
  },
  homeCountdownUntil: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  homeCountdownDays: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F766E',
  },
  titlePanel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 10,
  },
  homeCountdownSchool: {
    flex: 1,
    paddingRight: 10,
  },
  homeCountdownNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  homeCountdownRankBadge: {
    backgroundColor: '#E6F4F1',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
    overflow: 'hidden',
  },
  homeCountdownUniversity: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  homeCountdownMeta: {
    fontSize: 12,
    color: '#64748B',
  },
  homeCountdownDaysColumn: {
    alignItems: 'flex-end',
  },
  homeCountdownUntil: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  homeCountdownDays: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F766E',
  },
  titlePanel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 10,
  },

  mypageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 14,
  },
  mypageCardDark: {
    backgroundColor: '#162032',
    borderColor: '#26354D',
  },
  mypageSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  mypageSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  targetSchoolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  targetSchoolName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  removeTargetButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeTargetButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  articleTitleText: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },

  floatingSettingsButton: {
    position: 'absolute',
    top: 52,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    zIndex: 50,
  },
  homeHeader: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
  },
  homeHeaderTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  quoteCardLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  quoteCardLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  quoteCardText: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 26,
    textAlign: 'center',
    marginVertical: 8,
  },
  quoteAttribution: {
    alignItems: 'flex-end',
    marginTop: 8,
  },
  quoteAuthorRole: {
    fontSize: 11,
    textAlign: 'right',
  },
  quoteAuthor: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },
  universityNameText: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    width: '100%',
  },
  articleCardFavoriteButton: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  articleCardFavoriteIcon: {
    fontSize: 13,
  },
  articleCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    alignItems: 'center',
  },
  addTargetButton: {
    backgroundColor: '#E6F4F1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  addTargetButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  targetRankBadge: {
    backgroundColor: '#E6F4F1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  targetRankBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },

  quoteCard: {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
    minHeight: 164,
    justifyContent: 'space-between',
  },
  homeCountdownList: {
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 16,
  },
  homeCountdownCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  guidelineSearchButton: {
    backgroundColor: '#134E4A',
    borderWidth: 1,
    borderColor: '#0F766E',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  unifiedTealButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },

  universityPanel: {
    width: 126,
    height: 82,
    alignSelf: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  mypageTealPillButton: {
    backgroundColor: '#E6F4F1',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  mypageTealPillButtonDark: {
    backgroundColor: '#134E4A',
    borderColor: '#0F766E',
  },
  mypageTealPillButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },

  mypageUnifiedActionBtn: {

    backgroundColor: '#134E4A',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#0D9488',
  
  },
  mypageUnifiedActionText: {

    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  
  },
});
