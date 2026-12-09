import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAutoDarkStyleSheet } from '../hooks/createAutoDarkStyleSheet';
import {
  getDaysUntil,
  getExamScheduleEntry,
  parseExamDate,
  type ExamScheduleMap,
  type TargetSchoolItem,
} from './ExamSchedulePlanner';
import LibraryCatalogSection from './LibraryCatalogSection';

export interface BookStudyPlan {
  id: string;
  title: string;
  subject: '数学' | '物理' | '英語' | '専門' | 'その他';
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  progress: number;  // 0 - 100
  memo?: string;
  currentLap?: number;     // 現在の周回数（初期値 1）
  targetLaps?: number;     // 目標周回数（初期値 3）
  unit?: 'ページ' | '章' | '問'; // 進捗単位（初期値 'ページ'）
  totalAmount?: number;    // 総ページ数・総章数・総問題数（初期値 100）
  completedAmount?: number;// 現在の周回で完了した数
  weaknessMemo?: string;   // 苦手・要復習メモ
  totalMinutes?: number;   // 累計学習時間（分）
  lastStudiedAt?: string;  // 最終学習日（YYYY-MM-DD）
};

export interface StudyLogEntry {
  id: string;
  bookId: string;
  bookTitle: string;
  subject: BookStudyPlan['subject'];
  minutes: number;
  startPage?: number;
  endPage?: number;
  unit?: 'ページ' | '章' | '問';
  memo?: string;
  recordedAt: string; // YYYY-MM-DD HH:mm
}

// 進捗率、残量、1日あたりノルマ、遅延判定を算出するヘルパー関数
export interface BookStudyPlanStats {
  currentLap: number;
  targetLaps: number;
  unit: 'ページ' | '章' | '問';
  totalAmount: number;
  completedAmount: number;
  progress: number;
  remainingAmount: number;
  daysRemaining: number;
  dailyRecommendation: string;
  isBehind: boolean;
}

export function calculateBookStudyPlanStats(plan: BookStudyPlan, today: Date = new Date()): BookStudyPlanStats {
  const targetLaps = plan.targetLaps ?? 3;
  const rawCurrentLap = plan.currentLap ?? 1;
  const currentLap = Math.min(Math.max(1, rawCurrentLap), targetLaps);
  const unit = plan.unit ?? 'ページ';
  const totalAmount = plan.totalAmount ?? 100;
  
  let completedAmount = plan.completedAmount;
  if (completedAmount === undefined) {
    // completedAmount が未設定の場合は既存の progress (0-100) から逆算
    completedAmount = Math.round((Math.max(0, Math.min(100, plan.progress)) / 100) * totalAmount);
  }
  
  const progress = totalAmount > 0 
    ? Math.min(100, Math.max(0, Math.round((completedAmount / totalAmount) * 100))) 
    : 0;

  const remainingAmount = Math.max(0, totalAmount - completedAmount);

  // 日数計算
  const startObj = new Date(plan.startDate);
  const endObj = new Date(plan.endDate);
  const todayTime = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const startTime = isNaN(startObj.getTime()) ? todayTime : startObj.getTime();
  const endTime = isNaN(endObj.getTime()) ? todayTime + 30 * 86400000 : endObj.getTime();

  const totalDurationDays = Math.max(1, Math.ceil((endTime - startTime) / (1000 * 60 * 60 * 24)));
  const elapsedDays = Math.max(0, Math.ceil((todayTime - startTime) / (1000 * 60 * 60 * 24)));
  const daysRemaining = Math.max(0, Math.ceil((endTime - todayTime) / (1000 * 60 * 60 * 24)));

  // 1日あたりの推奨ペース
  let dailyRecommendation = '完了';
  if (remainingAmount > 0) {
    if (daysRemaining > 0) {
      const perDay = (remainingAmount / daysRemaining).toFixed(1);
      dailyRecommendation = `あと ${perDay.endsWith('.0') ? Math.round(Number(perDay)) : perDay} ${unit}/日`;
    } else {
      const perDay = remainingAmount;
      dailyRecommendation = `今日中に ${perDay} ${unit}`;
    }
  }

  // 遅延判定 (isBehind)
  // 経過日数の割合と、完了量の割合を比較する
  let isBehind = false;
  if (totalDurationDays > 0 && totalAmount > 0) {
    const expectedProgressRatio = Math.min(1, Math.max(0, elapsedDays / totalDurationDays));
    const currentProgressRatio = completedAmount / totalAmount;
    // 期待される進捗に対して 10% 以上遅れている、または期限を過ぎていて完了していない場合
    if (currentProgressRatio < expectedProgressRatio - 0.1 || (daysRemaining === 0 && remainingAmount > 0)) {
      isBehind = true;
    }
  }

  return {
    currentLap,
    targetLaps,
    unit,
    totalAmount,
    completedAmount,
    progress,
    remainingAmount,
    daysRemaining,
    dailyRecommendation,
    isBehind,
  };
}

export interface CustomCalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: 'TOEIC' | '模試・試験' | '出願・手続き' | 'その他';
  memo?: string;
}

interface ReferenceBookOption {
  title: string;
  subject?: string;
  author?: string;
  description?: string;
  [key: string]: unknown;
}

interface Props {
  targets: TargetSchoolItem[];
  examSchedules: ExamScheduleMap;
  referenceBooks: ReferenceBookOption[];
  isDarkTheme?: boolean;
  onOpenScheduleTab?: () => void;
}

const BOOK_PLANS_STORAGE_KEY = 'hennyu_book_study_plans_v1';
const CUSTOM_EVENTS_STORAGE_KEY = 'hennyu_custom_calendar_events_v1';
const PINNED_IDS_STORAGE_KEY = 'hennyu_pinned_calendar_ids_v1';

const SUBJECT_OPTIONS: Array<BookStudyPlan['subject']> = ['数学', '物理', '英語', '専門', 'その他'];
const LAP_OPTIONS = [1, 2, 3, 4, 5];
const UNIT_OPTIONS: Array<'ページ' | '章' | '問'> = ['ページ', '章', '問'];
const CUSTOM_CATEGORY_OPTIONS: Array<CustomCalendarEvent['category']> = ['TOEIC', '模試・試験', '出願・手続き', 'その他'];

function getCustomCategoryColor(category: CustomCalendarEvent['category']): string {
  switch (category) {
    case 'TOEIC':
      return '#2563EB'; // Blue
    case '模試・試験':
      return '#7C3AED'; // Purple
    case '出願・手続き':
      return '#EA580C'; // Orange
    case 'その他':
    default:
      return '#64748B'; // Slate
  }
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

type CalendarEventItem = {
  id: string;
  date: string;
  type: 'exam' | 'deadline' | 'book' | 'custom';
  title: string;
  subtitle: string;
  badge: string;
  color: string;
  memo?: string;
};

export default function ExamCalendarHub({
  targets,
  examSchedules,
  referenceBooks,
  isDarkTheme = false,
  onOpenScheduleTab,
}: Props) {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [subTab, setSubTab] = useState<'timeline' | 'books'>('timeline');
  const [showCatalog, setShowCatalog] = useState(false);

  const [bookPlans, setBookPlans] = useState<BookStudyPlan[]>([]);
  const [customEvents, setCustomEvents] = useState<CustomCalendarEvent[]>([]);
  const [pinnedEventIds, setPinnedEventIds] = useState<string[]>([]);
  const [scheduleFilter, setScheduleFilter] = useState<'all' | 'exam' | 'toeic' | 'book'>('all');

  // 参考書計画モーダル用 state
  const [bookModalVisible, setBookModalVisible] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [bookTitle, setBookTitle] = useState('');
  const [bookSubject, setBookSubject] = useState<BookStudyPlan['subject']>('数学');
  const [bookStart, setBookStart] = useState(todayKey);
  const [bookEnd, setBookEnd] = useState(toDateKey(addDays(today, 30)));
  const [bookProgress, setBookProgress] = useState('0');
  const [bookMemo, setBookMemo] = useState('');

  // 拡張参考書フォーム state
  const [bookTargetLaps, setBookTargetLaps] = useState<number>(3);
  const [bookUnit, setBookUnit] = useState<'ページ' | '章' | '問'>('ページ');
  const [bookTotalAmount, setBookTotalAmount] = useState('100');
  const [bookCompletedAmount, setBookCompletedAmount] = useState('0');
  const [bookWeaknessMemo, setBookWeaknessMemo] = useState('');
  const [showAdvancedBookOptions, setShowAdvancedBookOptions] = useState(false);

  // スタディプラス風：学習ログ & 記録モーダル用 state
  const [studyLogs, setStudyLogs] = useState<StudyLogEntry[]>([]);
  const [recordModalVisible, setRecordModalVisible] = useState(false);
  const [recordingBook, setRecordingBook] = useState<BookStudyPlan | null>(null);
  const [recordMinutes, setRecordMinutes] = useState<number>(30);
  const [recordCustomMinutes, setRecordCustomMinutes] = useState<string>('30');
  const [recordStartPage, setRecordStartPage] = useState<string>('');
  const [recordEndPage, setRecordEndPage] = useState<string>('');
  const [recordMemo, setRecordMemo] = useState<string>('');
  const [recordAdvanceLap, setRecordAdvanceLap] = useState<boolean>(false);

  // カスタム予定追加/編集モーダル用 state
  const [isAddEventModalVisible, setIsAddEventModalVisible] = useState(false);
  const [editingCustomId, setEditingCustomId] = useState<string | null>(null);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDate, setNewEventDate] = useState(todayKey);
  const [newEventCategory, setNewEventCategory] = useState<CustomCalendarEvent['category']>('TOEIC');
  const [newEventMemo, setNewEventMemo] = useState('');
  const [newEventPinned, setNewEventPinned] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const rawBooks = await AsyncStorage.getItem(BOOK_PLANS_STORAGE_KEY);
        if (rawBooks) {
          const parsed = JSON.parse(rawBooks);
          if (Array.isArray(parsed)) {
            const sanitized = parsed.map((b: BookStudyPlan) => {
              const targetLaps = b.targetLaps ?? 3;
              const rawCurrent = b.currentLap ?? 1;
              const clampedCurrent = Math.min(Math.max(1, rawCurrent), targetLaps);
              return {
                ...b,
                currentLap: clampedCurrent,
                targetLaps,
              };
            });
            setBookPlans(sanitized);
          }
        } else {
          setBookPlans([
            {
              id: 'sample_book_1',
              title: '編入数学徹底研究',
              subject: '数学',
              startDate: todayKey,
              endDate: toDateKey(addDays(today, 45)),
              progress: 25,
              memo: '例題と類題を2周する',
            },
          ]);
        }
      } catch {}

      try {
        const rawCustom = await AsyncStorage.getItem(CUSTOM_EVENTS_STORAGE_KEY);
        if (rawCustom) {
          const parsedCustom = JSON.parse(rawCustom);
          if (Array.isArray(parsedCustom)) setCustomEvents(parsedCustom);
        } else {
          setCustomEvents([
            {
              id: 'sample_custom_1',
              title: 'TOEIC公開テスト',
              date: toDateKey(addDays(today, 14)),
              category: 'TOEIC',
              memo: '目標スコア750点以上',
            },
          ]);
        }
      } catch {}

      try {
        try {
        const rawLogs = await AsyncStorage.getItem('@hennyu_studyplus_logs_v1');
        if (rawLogs) {
          const parsedLogs = JSON.parse(rawLogs);
          if (Array.isArray(parsedLogs)) setStudyLogs(parsedLogs);
        }
      } catch {}

      const rawPinned = await AsyncStorage.getItem(PINNED_IDS_STORAGE_KEY);
        if (rawPinned) {
          const parsedPinned = JSON.parse(rawPinned);
          if (Array.isArray(parsedPinned)) setPinnedEventIds(parsedPinned);
        } else {
          setPinnedEventIds(['sample_custom_1']);
        }
      } catch {}
    })();
  }, [today, todayKey]);

  const persistBooks = async (next: BookStudyPlan[]) => {
    const sanitized = next.map((b) => {
      const targetLaps = b.targetLaps ?? 3;
      const rawCurrent = b.currentLap ?? 1;
      const clampedCurrent = Math.min(Math.max(1, rawCurrent), targetLaps);
      return {
        ...b,
        currentLap: clampedCurrent,
        targetLaps,
      };
    });
    setBookPlans(sanitized);
    try {
      await AsyncStorage.setItem(BOOK_PLANS_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {}
  };

  const persistStudyLogs = async (nextLogs: StudyLogEntry[]) => {
    setStudyLogs(nextLogs);
    try {
      await AsyncStorage.setItem('@hennyu_studyplus_logs_v1', JSON.stringify(nextLogs));
    } catch {}
  };

  const handleSaveBook = async () => {
    const trimmedTitle = bookTitle.trim();
    if (!trimmedTitle) {
      Alert.alert('入力エラー', '参考書名を入力してください。');
      return;
    }
    const parsedTotal = Math.max(1, parseInt(bookTotalAmount, 10) || 100);
    const parsedLaps = Math.max(1, bookTargetLaps || 3);
    if (editingBookId) {
      const next = bookPlans.map((b) =>
        b.id === editingBookId
          ? {
              ...b,
              title: trimmedTitle,
              subject: bookSubject,
              totalAmount: parsedTotal,
              targetLaps: parsedLaps,
              weaknessMemo: bookWeaknessMemo.trim() || undefined,
            }
          : b
      );
      await persistBooks(next);
    } else {
      const newPlan: BookStudyPlan = {
        id: 'book_' + Date.now(),
        title: trimmedTitle,
        subject: bookSubject,
        startDate: bookStart || todayKey,
        endDate: bookEnd || toDateKey(addDays(today, 30)),
        progress: 0,
        currentLap: 1,
        targetLaps: parsedLaps,
        unit: 'ページ',
        totalAmount: parsedTotal,
        completedAmount: 0,
        weaknessMemo: bookWeaknessMemo.trim() || undefined,
        totalMinutes: 0,
      };
      await persistBooks([newPlan, ...bookPlans]);
    }
    setBookModalVisible(false);
  };

  const openStudyRecordModal = (plan: BookStudyPlan) => {
    const stats = calculateBookStudyPlanStats(plan, today);
    setRecordingBook(plan);
    setRecordMinutes(30);
    setRecordCustomMinutes('30');
    setRecordStartPage(String(stats.completedAmount));
    setRecordEndPage(String(Math.min(stats.totalAmount, stats.completedAmount + 10)));
    setRecordMemo('');
    setRecordAdvanceLap(false);
    setRecordModalVisible(true);
  };

  const handleSaveStudyRecord = async () => {
    if (!recordingBook) return;
    const mins = Math.max(1, parseInt(recordCustomMinutes, 10) || recordMinutes || 30);
    const sPage = recordStartPage.trim() !== '' ? Math.max(0, parseInt(recordStartPage, 10) || 0) : undefined;
    const ePage = recordEndPage.trim() !== '' ? Math.max(0, parseInt(recordEndPage, 10) || 0) : undefined;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    const newLog: StudyLogEntry = {
      id: 'log_' + Date.now(),
      bookId: recordingBook.id,
      bookTitle: recordingBook.title,
      subject: recordingBook.subject,
      minutes: mins,
      startPage: sPage,
      endPage: ePage,
      unit: recordingBook.unit ?? 'ページ',
      memo: recordMemo.trim() || undefined,
      recordedAt: `${todayKey} ${hh}:${mm}`,
    };

    const nextLogs = [newLog, ...studyLogs].slice(0, 50);
    await persistStudyLogs(nextLogs);

    const nextBooks = bookPlans.map((b) => {
      if (b.id !== recordingBook.id) return b;
      const stats = calculateBookStudyPlanStats(b, today);
      let nextLap = stats.currentLap;
      let nextCompleted = ePage !== undefined ? ePage : stats.completedAmount;
      const total = stats.totalAmount || 100;
      if (recordAdvanceLap) {
        nextLap = Math.min(stats.targetLaps, stats.currentLap + 1);
        nextCompleted = 0;
      }
      const nextProgress = Math.min(100, Math.round((nextCompleted / Math.max(1, total)) * 100));
      return {
        ...b,
        currentLap: nextLap,
        completedAmount: nextCompleted,
        progress: nextProgress,
        totalMinutes: (b.totalMinutes ?? 0) + mins,
        lastStudiedAt: todayKey,
        weaknessMemo: recordMemo.trim() ? recordMemo.trim() : b.weaknessMemo,
      };
    });
    await persistBooks(nextBooks);
    setRecordModalVisible(false);
  };

  const persistCustomEvents = async (next: CustomCalendarEvent[]) => {
    setCustomEvents(next);
    try {
      await AsyncStorage.setItem(CUSTOM_EVENTS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const persistPinnedIds = async (next: string[]) => {
    setPinnedEventIds(next);
    try {
      await AsyncStorage.setItem(PINNED_IDS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const togglePinItem = (itemId: string) => {
    const exists = pinnedEventIds.includes(itemId);
    const next = exists ? pinnedEventIds.filter((id) => id !== itemId) : [...pinnedEventIds, itemId];
    persistPinnedIds(next);
  };

  const allEvents = useMemo<CalendarEventItem[]>(() => {
    const items: CalendarEventItem[] = [];

    targets.forEach((target, idx) => {
      const entry = getExamScheduleEntry(examSchedules, target, idx);
      const label = `第${idx + 1}志望 ${target.university}`;
      if (entry?.deadlineDate) {
        items.push({
          id: `deadline_${idx}_${entry.deadlineDate}`,
          date: entry.deadlineDate,
          type: 'deadline',
          title: `${label} 出願締切`,
          subtitle: target.faculty || '募集要項の提出期限を確認',
          badge: '出願締切',
          color: '#EA580C',
        });
      }
      if (entry?.examDate) {
        items.push({
          id: `exam_${idx}_${entry.examDate}`,
          date: entry.examDate,
          type: 'exam',
          title: `${label} 本試験日`,
          subtitle: target.faculty || '筆記・面接試験',
          badge: '試験日',
          color: '#DC2626',
        });
      }
    });

    bookPlans.forEach((b) => {
      if (b.endDate) {
        const stats = calculateBookStudyPlanStats(b, today);
        items.push({
          id: `book_end_${b.id}`,
          date: b.endDate,
          type: 'book',
          title: `【${b.subject}】${b.title} 完了目標`,
          subtitle: `期間: ${b.startDate} 〜 ${b.endDate}（周回 ${stats.currentLap}/${stats.targetLaps}周, 進捗 ${stats.progress}%）`,
          badge: '参考書期限',
          color: '#0D9488',
          memo: b.memo,
        });
      }
    });

    customEvents.forEach((ev) => {
      if (ev.date) {
        items.push({
          id: `custom_${ev.id}`,
          date: ev.date,
          type: 'custom',
          title: ev.title,
          subtitle: ev.memo ? ev.memo : `カテゴリ: ${ev.category}`,
          badge: ev.category,
          color: getCustomCategoryColor(ev.category),
          memo: ev.memo,
        });
      }
    });

    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [targets, examSchedules, bookPlans, customEvents]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEventItem[]> = {};
    allEvents.forEach((ev) => {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    });
    return map;
  }, [allEvents]);

  const matchesFilter = (ev: CalendarEventItem, filter: 'all' | 'exam' | 'toeic' | 'book') => {
    if (filter === 'all') return true;
    if (filter === 'exam') {
      return ev.type === 'exam' || ev.type === 'deadline' || (ev.type === 'custom' && ev.badge === '出願・手続き');
    }
    if (filter === 'toeic') {
      return ev.type === 'custom' && (ev.badge === 'TOEIC' || ev.badge === '模試・試験');
    }
    if (filter === 'book') {
      return ev.type === 'book';
    }
    return true;
  };

  const filteredAllEvents = useMemo(
    () => allEvents.filter((ev) => matchesFilter(ev, scheduleFilter)),
    [allEvents, scheduleFilter],
  );

  const filteredEventsByDate = useMemo(() => {
    const map: Record<string, CalendarEventItem[]> = {};
    filteredAllEvents.forEach((ev) => {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    });
    return map;
  }, [filteredAllEvents]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ dateKey: string | null; day: number | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dateKey: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateKey: key, day: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dateKey: null, day: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedDayEvents = filteredEventsByDate[selectedDateKey] ?? [];
  const upcomingEvents = useMemo(
    () => filteredAllEvents.filter((ev) => ev.date >= todayKey),
    [filteredAllEvents, todayKey],
  );

  const pinnedEvents = useMemo(() => {
    return allEvents.filter((ev) => pinnedEventIds.includes(ev.id) && ev.date >= todayKey);
  }, [allEvents, pinnedEventIds, todayKey]);

  // 全参考書の科目別統計情報サマリー
  const overallSummary = useMemo(() => {
    if (bookPlans.length === 0) {
      return { avgProgress: 0, subjects: {} as Record<string, { count: number; avgProgress: number }> };
    }
    let totalProgSum = 0;
    const subjMap: Record<string, { count: number; sumProg: number }> = {};
    SUBJECT_OPTIONS.forEach((s) => {
      subjMap[s] = { count: 0, sumProg: 0 };
    });

    bookPlans.forEach((b) => {
      const stats = calculateBookStudyPlanStats(b, today);
      totalProgSum += stats.progress;
      if (!subjMap[b.subject]) {
        subjMap[b.subject] = { count: 0, sumProg: 0 };
      }
      subjMap[b.subject].count += 1;
      subjMap[b.subject].sumProg += stats.progress;
    });

    const avgProgress = Math.round(totalProgSum / bookPlans.length);
    const subjectsResult: Record<string, { count: number; avgProgress: number }> = {};
    Object.keys(subjMap).forEach((s) => {
      const item = subjMap[s];
      subjectsResult[s] = {
        count: item.count,
        avgProgress: item.count > 0 ? Math.round(item.sumProg / item.count) : 0,
      };
    });

    return { avgProgress, subjects: subjectsResult };
  }, [bookPlans, today]);

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const openNewBookModal = (presetTitle = '', presetSubject: BookStudyPlan['subject'] = '数学') => {
    setEditingBookId(null);
    setBookTitle(presetTitle);
    setBookSubject(presetSubject);
    setBookStart(todayKey);
    setBookEnd(toDateKey(addDays(today, 30)));
    setBookProgress('0');
    setBookMemo('');
    setBookTargetLaps(3);
    setBookUnit('ページ');
    setBookTotalAmount('100');
    setBookCompletedAmount('0');
    setBookWeaknessMemo('');
    setBookModalVisible(true);
  };

  const openEditBookModal = (plan: BookStudyPlan) => {
    const stats = calculateBookStudyPlanStats(plan, today);
    setEditingBookId(plan.id);
    setBookTitle(plan.title);
    setBookSubject(plan.subject);
    setBookStart(plan.startDate);
    setBookEnd(plan.endDate);
    setBookProgress(String(stats.progress));
    setBookMemo(plan.memo ?? '');
    setBookTargetLaps(stats.targetLaps);
    setBookUnit(stats.unit);
    setBookTotalAmount(String(stats.totalAmount));
    setBookCompletedAmount(String(stats.completedAmount));
    setBookWeaknessMemo(plan.weaknessMemo ?? '');
    setBookModalVisible(true);
  };

  const openNewCustomEventModal = () => {
    setEditingCustomId(null);
    setNewEventTitle('');
    setNewEventDate(selectedDateKey || todayKey);
    setNewEventCategory('TOEIC');
    setNewEventMemo('');
    setNewEventPinned(true);
    setIsAddEventModalVisible(true);
  };

  const openEditCustomEventModal = (ev: CalendarEventItem) => {
    const realId = ev.id.replace(/^custom_/, '');
    const found = customEvents.find((c) => c.id === realId);
    if (!found) return;
    setEditingCustomId(found.id);
    setNewEventTitle(found.title);
    setNewEventDate(found.date);
    setNewEventCategory(found.category);
    setNewEventMemo(found.memo ?? '');
    setNewEventPinned(pinnedEventIds.includes(ev.id));
    setIsAddEventModalVisible(true);
  };

  const handleSaveCustomEvent = () => {
    const trimmed = newEventTitle.trim();
    if (!trimmed) {
      Alert.alert('入力エラー', '予定タイトルを入力してください。');
      return;
    }
    if (!parseExamDate(newEventDate)) {
      Alert.alert('日付形式エラー', '日付は YYYY-MM-DD 形式で入力してください。');
      return;
    }

    const newId = editingCustomId ? editingCustomId : `${Date.now()}`;
    const fullItemId = `custom_${newId}`;

    if (editingCustomId) {
      persistCustomEvents(
        customEvents.map((c) =>
          c.id === editingCustomId
            ? {
                ...c,
                title: trimmed,
                date: newEventDate,
                category: newEventCategory,
                memo: newEventMemo.trim(),
              }
            : c,
        ),
      );
    } else {
      persistCustomEvents([
        ...customEvents,
        {
          id: newId,
          title: trimmed,
          date: newEventDate,
          category: newEventCategory,
          memo: newEventMemo.trim(),
        },
      ]);
    }

    if (newEventPinned && !pinnedEventIds.includes(fullItemId)) {
      persistPinnedIds([...pinnedEventIds, fullItemId]);
    } else if (!newEventPinned && pinnedEventIds.includes(fullItemId)) {
      persistPinnedIds(pinnedEventIds.filter((id) => id !== fullItemId));
    }

    setIsAddEventModalVisible(false);
  };

  const handleDeleteCustomEvent = (eventId: string) => {
    const realId = eventId.replace(/^custom_/, '');
    persistCustomEvents(customEvents.filter((c) => c.id !== realId));
    if (pinnedEventIds.includes(eventId)) {
      persistPinnedIds(pinnedEventIds.filter((id) => id !== eventId));
    }
  };

  const handleSaveBookPlan = () => {
    const trimmed = bookTitle.trim();
    if (!trimmed) {
      Alert.alert('入力エラー', '参考書名を入力してください。');
      return;
    }
    if (!parseExamDate(bookStart) || !parseExamDate(bookEnd)) {
      Alert.alert('日付形式エラー', '開始日・完了予定日は YYYY-MM-DD 形式で入力してください。');
      return;
    }
    if (bookStart > bookEnd) {
      Alert.alert('期間エラー', '完了予定日は開始日以降の日付にしてください。');
      return;
    }

    const totalAmt = Math.max(1, Number(bookTotalAmount) || 100);
    const compAmt = Math.max(0, Math.min(totalAmt, Number(bookCompletedAmount) || 0));
    const prog = Math.min(100, Math.max(0, Math.round((compAmt / totalAmt) * 100)));

    if (editingBookId) {
      persistBooks(
        bookPlans.map((b) =>
          b.id === editingBookId
            ? {
                ...b,
                title: trimmed,
                subject: bookSubject,
                startDate: bookStart,
                endDate: bookEnd,
                progress: prog,
                memo: bookMemo.trim(),
                targetLaps: bookTargetLaps,
                unit: bookUnit,
                totalAmount: totalAmt,
                completedAmount: compAmt,
                weaknessMemo: bookWeaknessMemo.trim(),
              }
            : b,
        ),
      );
    } else {
      persistBooks([
        ...bookPlans,
        {
          id: `book_${Date.now()}`,
          title: trimmed,
          subject: bookSubject,
          startDate: bookStart,
          endDate: bookEnd,
          progress: prog,
          memo: bookMemo.trim(),
          currentLap: 1,
          targetLaps: bookTargetLaps,
          unit: bookUnit,
          totalAmount: totalAmt,
          completedAmount: compAmt,
          weaknessMemo: bookWeaknessMemo.trim(),
        },
      ]);
    }
    setBookModalVisible(false);
  };

  const handleDeleteBookPlan = (id: string) => {
    persistBooks(bookPlans.filter((b) => b.id !== id));
  };

  const handleUpdateCompletedAmount = (id: string, delta: number) => {
    persistBooks(
      bookPlans.map((b) => {
        if (b.id !== id) return b;
        const totalAmount = b.totalAmount ?? 100;
        const currentLap = b.currentLap ?? 1;
        const targetLaps = b.targetLaps ?? 3;
        let completedAmount = b.completedAmount ?? Math.round((b.progress / 100) * totalAmount);

        let nextComp = completedAmount;
        let nextLap = currentLap;

        if (delta > 0) {
          nextComp = completedAmount + delta;
          if (nextComp > totalAmount) {
            if (currentLap < targetLaps) {
              nextLap = currentLap + 1;
              nextComp = nextComp - totalAmount;
            } else {
              nextComp = totalAmount;
            }
          }
        } else if (delta < 0) {
          // マイナス調整ロジック
          const isCompletedFinal = currentLap === targetLaps && completedAmount >= totalAmount;
          if (isCompletedFinal) {
            nextLap = targetLaps;
            nextComp = Math.max(0, totalAmount - 1);
          } else if (completedAmount > 0) {
            nextComp = completedAmount - 1;
          } else {
            // completedAmount === 0 の場合
            if (currentLap > 1) {
              nextLap = currentLap - 1;
              nextComp = Math.max(0, totalAmount - 1);
            } else {
              nextComp = 0;
            }
          }
        }

        const nextProgress = totalAmount > 0 
          ? Math.min(100, Math.max(0, Math.round((nextComp / totalAmount) * 100))) 
          : b.progress;

        return {
          ...b,
          currentLap: Math.min(Math.max(1, nextLap), targetLaps),
          completedAmount: Math.max(0, Math.min(totalAmount, nextComp)),
          progress: nextProgress,
        };
      }),
    );
  };

  const handleAdvanceLap = (plan: BookStudyPlan) => {
    const targetLaps = plan.targetLaps ?? 3;
    const currentLap = plan.currentLap ?? 1;
    if (currentLap >= targetLaps) {
      return;
    }
    const nextLap = Math.min(targetLaps, currentLap + 1);
    
    persistBooks(
      bookPlans.map((b) => {
        if (b.id !== plan.id) return b;
        return {
          ...b,
          currentLap: nextLap,
          completedAmount: 0,
          progress: 0,
        };
      }),
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.heading, isDarkTheme && styles.textLight]}>受験カレンダー</Text>
      </View>

      <View style={[styles.summaryStrip, isDarkTheme && styles.cardDark]}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNum}>{targets.length}</Text>
          <Text style={styles.summaryLabel}>志望校</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryNum, { color: '#0D9488' }]}>{bookPlans.length}</Text>
          <Text style={styles.summaryLabel}>参考書計画</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryNum, { color: '#D97706' }]}>{pinnedEvents.length}</Text>
          <Text style={styles.summaryLabel}>ピン留め重要</Text>
        </View>
      </View>

      {/* ピン留め中の重要カウントダウンバナー / 横スクロール */}
      {pinnedEvents.length > 0 ? (
        <View style={[styles.pinnedBannerContainer, isDarkTheme && styles.cardDark]}>
          <View style={styles.pinnedHeaderRow}>
            <Text style={[styles.pinnedHeaderTitle, isDarkTheme && styles.textLight]}>
              📌 ピン留め中の重要カウントダウン
            </Text>
            <Text style={styles.pinnedHeaderSub}>{pinnedEvents.length}件固定中</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {pinnedEvents.map((ev) => {
              const parsed = parseExamDate(ev.date);
              const daysLeft = parsed ? getDaysUntil(today, parsed) : null;
              return (
                <TouchableOpacity
                  key={`pinned_card_${ev.id}`}
                  style={[styles.pinnedCard, isDarkTheme && styles.pinnedCardDark]}
                  onPress={() => {
                    if (parsed) {
                      setViewYear(parsed.getFullYear());
                      setViewMonth(parsed.getMonth());
                      setSelectedDateKey(ev.date);
                    }
                  }}
                >
                  <View style={styles.pinnedCardTop}>
                    <View style={[styles.eventBadge, { backgroundColor: ev.color }]}>
                      <Text style={styles.eventBadgeText}>{ev.badge}</Text>
                    </View>
                    <Text style={styles.pinnedCardDate}>{ev.date}</Text>
                  </View>
                  <Text style={[styles.pinnedCardTitle, isDarkTheme && styles.textLight]} numberOfLines={1}>
                    {ev.title}
                  </Text>
                  <View style={styles.pinnedCountdownRow}>
                    <Text style={styles.pinnedCountdownLabel}>残り</Text>
                    <Text style={styles.pinnedCountdownNum}>
                      {daysLeft === null ? '--' : daysLeft === 0 ? '本日' : daysLeft < 0 ? '終了' : `${daysLeft}日`}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <View style={[styles.pinnedEmptyBanner, isDarkTheme && styles.cardDark]}>
          <Text style={styles.pinnedEmptyText}>
            💡 タイムラインの <Text style={{ fontWeight: '800' }}>📌</Text> ボタンから重要予定をここに固定できます。
          </Text>
        </View>
      )}

      <View style={[styles.calendarCard, isDarkTheme && styles.cardDark]}>
        <View style={styles.monthHeader}>
          <TouchableOpacity onPress={() => shiftMonth(-1)} style={styles.monthNavBtn}>
            <Text style={[styles.monthNavText, isDarkTheme && styles.textLight]}>◀</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setViewYear(today.getFullYear());
              setViewMonth(today.getMonth());
              setSelectedDateKey(todayKey);
            }}
          >
            <Text style={[styles.monthTitle, isDarkTheme && styles.textLight]}>
              {viewYear}年 {viewMonth + 1}月
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => shiftMonth(1)} style={styles.monthNavBtn}>
            <Text style={[styles.monthNavText, isDarkTheme && styles.textLight]}>▶</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#EA580C' }]} />
            <Text style={styles.legendText}>出願締切</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
            <Text style={styles.legendText}>試験日</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#0D9488' }]} />
            <Text style={styles.legendText}>参考書期限</Text>
          </View>
        </View>

        <View style={styles.weekRow}>
          {['日', '月', '火', '水', '木', '金', '土'].map((w, i) => (
            <Text
              key={w}
              style={[
                styles.weekLabel,
                i === 0 && { color: '#DC2626' },
                i === 6 && { color: '#2563EB' },
              ]}
            >
              {w}
            </Text>
          ))}
        </View>

        <View style={styles.daysGrid}>
          {calendarCells.map((cell, idx) => {
            if (!cell.dateKey || !cell.day) {
              return <View key={`empty_${idx}`} style={styles.dayCell} />;
            }
            const isSelected = cell.dateKey === selectedDateKey;
            const isToday = cell.dateKey === todayKey;
            const dayEvents = filteredEventsByDate[cell.dateKey] ?? [];
            const hasActiveBook =
              (scheduleFilter === 'all' || scheduleFilter === 'book') &&
              bookPlans.some(
                (b) => b.startDate <= cell.dateKey! && cell.dateKey! <= b.endDate,
              );

            return (
              <TouchableOpacity
                key={cell.dateKey}
                onPress={() => setSelectedDateKey(cell.dateKey!)}
                style={[
                  styles.dayCell,
                  isToday && styles.dayCellToday,
                  isSelected && (isDarkTheme ? styles.dayCellSelectedDark : styles.dayCellSelectedLight),
                ]}
              >
                <Text
                  style={[
                    styles.dayNumber,
                    isDarkTheme && styles.textLight,
                    isSelected && (isDarkTheme ? { color: '#FFFFFF', fontWeight: '800' } : { color: '#0F766E', fontWeight: '800' }),
                  ]}
                >
                  {cell.day}
                </Text>
                <View style={styles.dotRow}>
                  {dayEvents.slice(0, 3).map((ev) => (
                    <View
                      key={ev.id}
                      style={[
                        styles.eventDot,
                        { backgroundColor: isSelected && isDarkTheme ? '#FFFFFF' : ev.color },
                      ]}
                    />
                  ))}
                </View>
                {hasActiveBook && (
                  <View
                    style={[
                      styles.studySpanBar,
                      { backgroundColor: isSelected && isDarkTheme ? 'rgba(255,255,255,0.75)' : '#99F6E4' },
                    ]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.selectedDayBox}>
          <Text style={[styles.selectedDayHeader, isDarkTheme && styles.textLight]}>
            {selectedDateKey} の予定・学習計画
          </Text>
          {selectedDayEvents.length === 0 ? (
            <Text style={styles.emptySmallText}>この日の締切・マイルストーンはありません</Text>
          ) : (
            <View style={{ gap: 6 }}>
              {selectedDayEvents.map((ev) => {
                const isCustom = ev.type === 'custom';
                return (
                  <View key={ev.id} style={styles.dayEventRow}>
                    <View style={[styles.eventBadge, { backgroundColor: ev.color }]}>
                      <Text style={styles.eventBadgeText}>{ev.badge}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.dayEventTitle, isDarkTheme && styles.textLight]}>
                        {ev.title}
                      </Text>
                      <Text style={styles.dayEventSub}>{ev.subtitle}</Text>
                    </View>
                    {isCustom && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <TouchableOpacity
                          onPress={() => openEditCustomEventModal(ev)}
                          style={styles.stepBtn}
                        >
                          <Text style={styles.stepBtnText}>編集</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleDeleteCustomEvent(ev.id)}
                          style={styles.stepBtn}
                        >
                          <Text style={[styles.stepBtnText, { color: '#DC2626' }]}>削除</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </View>

      <View style={[styles.subSegmentBar, isDarkTheme && styles.cardDark]}>
        {[
          { key: 'timeline', label: '日程一覧' },
          { key: 'books', label: '参考書計画' },
        ].map((tab) => {
          const active = subTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setSubTab(tab.key as typeof subTab)}
              style={[
                styles.subSegmentBtn,
                active && (isDarkTheme ? styles.subSegmentBtnActiveDark : styles.subSegmentBtnActiveLight),
              ]}
            >
              <Text style={[styles.subSegmentText, active && styles.subSegmentTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {subTab === 'timeline' && (
        <View style={[styles.sectionCard, isDarkTheme && styles.cardDark]}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, isDarkTheme && styles.textLight]}>
                今後の重要スケジュール
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TouchableOpacity
                onPress={openNewCustomEventModal}
                style={styles.smallPrimaryBtn}
                accessibilityRole="button"
              >
                <Text style={styles.smallPrimaryBtnText}>＋ 予定を追加</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* フィルターチップ群 */}
          <View style={styles.filterRow}>
            {[
              { key: 'all', label: 'すべて' },
              { key: 'exam', label: '試験・出願' },
              { key: 'toeic', label: 'TOEIC・模試' },
              { key: 'book', label: '参考書計画' },
            ].map((filterItem) => {
              const active = scheduleFilter === filterItem.key;
              return (
                <TouchableOpacity
                  key={filterItem.key}
                  onPress={() => setScheduleFilter(filterItem.key as typeof scheduleFilter)}
                  style={[
                    styles.filterChip,
                    isDarkTheme && styles.filterChipDark,
                    active && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isDarkTheme && styles.filterChipTextDark,
                      active && styles.filterChipTextActive,
                    ]}
                  >
                    {filterItem.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {upcomingEvents.length === 0 ? (
            <Text style={styles.emptySmallText}>
              登録された予定がありません。マイページで志望校の試験日を設定するか、参考書計画・カスタム予定を追加してください。
            </Text>
          ) : (
            <View style={{ gap: 10 }}>
              {upcomingEvents.map((ev) => {
                const parsed = parseExamDate(ev.date);
                const daysLeft = parsed ? getDaysUntil(today, parsed) : null;
                const isCustom = ev.type === 'custom';
                const isPinned = pinnedEventIds.includes(ev.id);

                return (
                  <View key={ev.id} style={styles.timelineRow}>
                    <TouchableOpacity
                      onPress={() => togglePinItem(ev.id)}
                      style={[styles.pinButton, isPinned && styles.pinButtonActive]}
                      accessibilityRole="button"
                      accessibilityLabel="ピン留め切替"
                    >
                      <Text style={[styles.pinButtonText, isPinned && styles.pinButtonTextActive]}>📌</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 }}
                      onPress={() => {
                        if (parsed) {
                          setViewYear(parsed.getFullYear());
                          setViewMonth(parsed.getMonth());
                          setSelectedDateKey(ev.date);
                        }
                      }}
                    >
                      <View style={[styles.timelineStripe, { backgroundColor: ev.color }]} />
                      <View style={{ flex: 1 }}>
                        <View style={styles.timelineTopRow}>
                          <Text style={styles.timelineDate}>{ev.date}</Text>
                          <View style={[styles.eventBadge, { backgroundColor: ev.color }]}>
                            <Text style={styles.eventBadgeText}>{ev.badge}</Text>
                          </View>
                        </View>
                        <Text style={[styles.timelineTitle, isDarkTheme && styles.textLight]}>
                          {ev.title}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    {daysLeft !== null && (
                      <View style={styles.daysLeftPill}>
                        <Text style={styles.daysLeftNum}>
                          {daysLeft === 0 ? '今日' : `あと${daysLeft}日`}
                        </Text>
                      </View>
                    )}

                    {isCustom && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 4 }}>
                        <TouchableOpacity
                          onPress={() => openEditCustomEventModal(ev)}
                          style={styles.stepBtn}
                        >
                          <Text style={styles.stepBtnText}>編集</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleDeleteCustomEvent(ev.id)}
                          style={styles.stepBtn}
                        >
                          <Text style={[styles.stepBtnText, { color: '#DC2626' }]}>削除</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}

      {subTab === 'books' && (
        <View style={[styles.sectionCard, isDarkTheme && styles.cardDark]}>
          {/* 科目別バランス＆全体達成率サマリーバー（タブ最上部） */}
          {/* 1. 学習サマリーカード（累計時間 & 登録冊数） */}
          <View style={[styles.summaryCardBox, isDarkTheme && styles.summaryCardBoxDark]}>
            <View style={styles.summaryCardTop}>
              <Text style={[styles.summaryCardTitle, isDarkTheme && styles.textLight]}>
                📚 マイ本棚・学習ログ
              </Text>
              <Text style={[styles.summaryOverallValText, isDarkTheme && styles.textLight]}>
                累計 {Math.round((bookPlans.reduce((acc, b) => acc + (b.totalMinutes ?? 0), 0) / 60) * 10) / 10}h（{bookPlans.length}冊）
              </Text>
            </View>
            {bookPlans.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginTop: 4 }}>
                {SUBJECT_OPTIONS.map((subj) => {
                  const subBooks = bookPlans.filter((b) => b.subject === subj);
                  if (subBooks.length === 0) return null;
                  const subHours = Math.round((subBooks.reduce((acc, b) => acc + (b.totalMinutes ?? 0), 0) / 60) * 10) / 10;
                  return (
                    <View key={`mini_chip_${subj}`} style={[styles.subjectMiniChip, isDarkTheme && styles.subjectMiniChipDark]}>
                      <Text style={[styles.subjectMiniChipText, isDarkTheme && styles.textLight]}>
                        {subj} <Text style={{ fontWeight: '800', color: '#0D9488' }}>{subHours}h</Text> ({subBooks.length}冊)
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* 2. マイ本棚ヘッダー */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, isDarkTheme && styles.textLight]}>
              マイ本棚
            </Text>
            <TouchableOpacity
              onPress={() => {
                setShowAdvancedBookOptions(false);
                openNewBookModal();
              }}
              style={styles.smallPrimaryBtn}
            >
              <Text style={styles.smallPrimaryBtnText}>＋ 本棚に追加</Text>
            </TouchableOpacity>
          </View>

          {bookPlans.length === 0 ? (
            <Text style={styles.emptySmallText}>
              「＋ 本棚に追加」からタイトルと科目を選ぶだけで、すぐに学習時間やページ数を記録できます。
            </Text>
          ) : (
            <View style={{ gap: 10 }}>
              {bookPlans.map((plan) => {
                const stats = calculateBookStudyPlanStats(plan, today);
                const fullId = `book_end_${plan.id}`;
                const isPinned = pinnedEventIds.includes(fullId);
                const totalMins = plan.totalMinutes ?? 0;
                const hoursText = totalMins >= 60 ? `${(totalMins / 60).toFixed(1)}時間` : `${totalMins}分`;

                return (
                  <View key={plan.id} style={[styles.bookPlanCard, isDarkTheme && styles.bookPlanCardDark]}>
                    <View style={styles.bookPlanTopRow}>
                      <View style={styles.bookPlanTopLeft}>
                        <TouchableOpacity
                          onPress={() => togglePinItem(fullId)}
                          style={[styles.pinButton, isPinned && styles.pinButtonActive]}
                        >
                          <Text style={[styles.pinButtonText, isPinned && styles.pinButtonTextActive]}>📌</Text>
                        </TouchableOpacity>
                        <View style={[styles.subjectTag, isDarkTheme && styles.subjectTagDark]}>
                          <Text style={[styles.subjectTagText, isDarkTheme && styles.subjectTagTextDark]}>{plan.subject}</Text>
                        </View>
                        <View style={[styles.lapBadgeCustom, isDarkTheme && styles.lapBadgeCustomDark]}>
                          <Text style={[styles.lapBadgeCustomText, isDarkTheme && { color: '#E2E8F0' }]}>
                            {stats.currentLap}周目
                          </Text>
                        </View>
                      </View>
                      <View style={styles.bookPlanTopRight}>
                        <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#0D9488' }}>
                          累計 {hoursText}
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            setShowAdvancedBookOptions(true);
                            openEditBookModal(plan);
                          }}
                          style={styles.editTextBtn}
                        >
                          <Text style={styles.editTextBtnLabel}>編集</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={{ marginVertical: 4 }}>
                      <Text style={[styles.bookPlanTitleNew, isDarkTheme && styles.textLight]} numberOfLines={2}>
                        {plan.title}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
                        <Text style={{ fontSize: 12, color: isDarkTheme ? '#94A3B8' : '#64748B', fontWeight: '600' }}>
                          現在: {stats.completedAmount}{stats.unit}まで {plan.lastStudiedAt ? `・最終 ${plan.lastStudiedAt.slice(5).replace('-', '/')}` : ''}
                        </Text>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#0D9488' }}>
                          {stats.progress}%
                        </Text>
                      </View>
                      <View style={[styles.progressTrackThick, isDarkTheme && styles.miniTrackDark, { marginTop: 4 }]}>
                        <View style={[styles.progressFill, { width: `${stats.progress}%` }]} />
                      </View>
                    </View>

                    <View style={styles.bookPlanFooterRowWithDivider}>
                      <View style={{ flex: 1, marginRight: 8 }}>
                        {!!plan.weaknessMemo ? (
                          <Text style={[styles.weaknessMemoText, isDarkTheme && { color: '#FCD34D' }]} numberOfLines={1}>
                            💬 {plan.weaknessMemo}
                          </Text>
                        ) : (
                          <Text style={{ fontSize: 11.5, color: '#64748B' }} numberOfLines={1}>
                            記録ボタンから時間・ページを追加
                          </Text>
                        )}
                      </View>
                      <TouchableOpacity
                        onPress={() => openStudyRecordModal(plan)}
                        style={{
                          backgroundColor: '#134E4A',
                          paddingHorizontal: 14,
                          paddingVertical: 7,
                          borderRadius: 999,
                          borderWidth: 1,
                          borderColor: '#0D9488',
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
                          ✎ 記録する
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* 3. スタディプラス風：学習タイムライン */}
          <View style={[styles.sectionHeaderRow, { marginTop: 18 }]}>
            <Text style={[styles.sectionTitle, isDarkTheme && styles.textLight]}>
              タイムライン（最近の学習記録）
            </Text>
            <Text style={{ fontSize: 11.5, color: '#64748B', fontWeight: '600' }}>
              {studyLogs.length}件
            </Text>
          </View>

          {studyLogs.length === 0 ? (
            <View style={[styles.bookPlanCard, isDarkTheme && styles.bookPlanCardDark, { alignItems: 'center', paddingVertical: 18 }]}>
              <Text style={{ fontSize: 12.5, color: isDarkTheme ? '#94A3B8' : '#64748B', textAlign: 'center', lineHeight: 19 }}>
                まだ学習記録がありません。
              </Text>
              <Text style={{ fontSize: 12, color: isDarkTheme ? '#94A3B8' : '#64748B', textAlign: 'center', marginTop: 2 }}>
                上の参考書の「✎ 記録する」を押すとここに積み上がります！
              </Text>
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              {studyLogs.slice(0, 15).map((log) => (
                <View key={log.id} style={[styles.bookPlanCard, isDarkTheme && styles.bookPlanCardDark, { paddingVertical: 10 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={[styles.subjectTag, isDarkTheme && styles.subjectTagDark]}>
                        <Text style={[styles.subjectTagText, isDarkTheme && styles.subjectTagTextDark]}>{log.subject}</Text>
                      </View>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#0D9488' }}>
                        ⏱ {log.minutes}分
                      </Text>
                      {log.endPage !== undefined && (
                        <Text style={{ fontSize: 12, fontWeight: '700', color: isDarkTheme ? '#E2E8F0' : '#334155' }}>
                          {log.startPage !== undefined ? `${log.startPage} → ${log.endPage}${log.unit ?? 'ページ'}` : `${log.endPage}${log.unit ?? 'ページ'}まで`}
                        </Text>
                      )}
                    </View>
                    <Text style={{ fontSize: 11, color: '#64748B' }}>
                      {log.recordedAt.slice(5).replace('-', '/')}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: isDarkTheme ? '#F8FAFC' : '#0F172A' }} numberOfLines={1}>
                    {log.bookTitle}
                  </Text>
                  {!!log.memo && (
                    <Text style={{ fontSize: 12, color: isDarkTheme ? '#CBD5E1' : '#475569', marginTop: 4, lineHeight: 17 }}>
                      {log.memo}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity
            onPress={() => setShowCatalog((v) => !v)}
            style={styles.catalogToggleBtn}
          >
            <Text style={styles.catalogToggleText}>
              {showCatalog ? '▲ 定番参考書カタログを閉じる' : '▼ 定番参考書カタログから追加する'}
            </Text>
          </TouchableOpacity>

          {showCatalog && (
            <View style={{ marginTop: 10 }}>
              <LibraryCatalogSection
                targets={targets.map((t) => ({ university: t.university }))}
                books={referenceBooks as any}
              />
            </View>
          )}
        </View>
      )}

      {/* スタディプラス風：学習記録モーダル */}
      <Modal
        visible={recordModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRecordModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, isDarkTheme && styles.cardDark]}>
            <Text style={[styles.modalTitle, isDarkTheme && styles.textLight]}>
              ✎ 学習を記録する
            </Text>
            {recordingBook && (
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0D9488', marginBottom: 10 }} numberOfLines={1}>
                📘 {recordingBook.title}
              </Text>
            )}

            <Text style={styles.inputLabel}>勉強時間（ワンタップ選択）</Text>
            <View style={styles.subjectRow}>
              {[15, 30, 45, 60, 90, 120].map((m) => (
                <TouchableOpacity
                  key={`min_${m}`}
                  onPress={() => {
                    setRecordMinutes(m);
                    setRecordCustomMinutes(String(m));
                  }}
                  style={[
                    styles.subjectChip,
                    Number(recordCustomMinutes) === m && styles.subjectChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.subjectChipText,
                      Number(recordCustomMinutes) === m && styles.subjectChipTextActive,
                    ]}
                  >
                    {m}分
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.dateTwoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>時間 (分)</Text>
                <TextInput
                  value={recordCustomMinutes}
                  onChangeText={setRecordCustomMinutes}
                  keyboardType="numeric"
                  placeholder="30"
                  placeholderTextColor="#94A3B8"
                  style={[styles.input, isDarkTheme && styles.inputDark]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>開始 ({recordingBook?.unit ?? 'ページ'})</Text>
                <TextInput
                  value={recordStartPage}
                  onChangeText={setRecordStartPage}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="#94A3B8"
                  style={[styles.input, isDarkTheme && styles.inputDark]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>終了 ({recordingBook?.unit ?? 'ページ'})</Text>
                <TextInput
                  value={recordEndPage}
                  onChangeText={setRecordEndPage}
                  keyboardType="numeric"
                  placeholder="10"
                  placeholderTextColor="#94A3B8"
                  style={[styles.input, isDarkTheme && styles.inputDark]}
                />
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setRecordAdvanceLap((v) => !v)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                marginTop: 10,
                paddingVertical: 6,
              }}
            >
              <Text style={{ fontSize: 14, color: recordAdvanceLap ? '#0D9488' : '#94A3B8', fontWeight: '800' }}>
                {recordAdvanceLap ? '☑' : '☐'} この記録で1周完了（次の周回へ進む）
              </Text>
            </TouchableOpacity>

            <Text style={styles.inputLabel}>一言メモ・感想（任意）</Text>
            <TextInput
              value={recordMemo}
              onChangeText={setRecordMemo}
              placeholder="例: 固有値と対角化の基本問題を解き切った！"
              placeholderTextColor="#94A3B8"
              style={[styles.input, isDarkTheme && styles.inputDark]}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                onPress={() => setRecordModalVisible(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveStudyRecord}
                style={styles.modalSaveBtn}
              >
                <Text style={styles.modalSaveText}>記録を保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 本棚追加・編集モーダル（タイトル＋科目だけで5秒登録） */}
      <Modal
        visible={bookModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setBookModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, isDarkTheme && styles.cardDark]}>
            <Text style={[styles.modalTitle, isDarkTheme && styles.textLight]}>
              {editingBookId ? '参考書情報を編集' : '＋ マイ本棚に追加'}
            </Text>

            <Text style={styles.inputLabel}>科目</Text>
            <View style={styles.subjectRow}>
              {SUBJECT_OPTIONS.map((subj) => (
                <TouchableOpacity
                  key={subj}
                  onPress={() => setBookSubject(subj)}
                  style={[
                    styles.subjectChip,
                    bookSubject === subj && styles.subjectChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.subjectChipText,
                      bookSubject === subj && styles.subjectChipTextActive,
                    ]}
                  >
                    {subj}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>参考書名</Text>
            <TextInput
              value={bookTitle}
              onChangeText={setBookTitle}
              placeholder="例: 編入数学徹底研究 / キャンパス・ゼミ"
              placeholderTextColor="#94A3B8"
              style={[styles.input, isDarkTheme && styles.inputDark]}
            />

            {referenceBooks.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ maxHeight: 34, marginTop: 6 }}
              >
                {referenceBooks.slice(0, 10).map((rb, idx) => (
                  <TouchableOpacity
                    key={`preset_${idx}`}
                    onPress={() => setBookTitle(rb.title)}
                    style={styles.presetChip}
                  >
                    <Text style={styles.presetChipText} numberOfLines={1}>
                      {rb.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <TouchableOpacity
              onPress={() => setShowAdvancedBookOptions((v) => !v)}
              style={{ marginTop: 12, paddingVertical: 4 }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#0D9488' }}>
                {showAdvancedBookOptions ? '▲ 詳細設定（ページ数・メモ）を閉じる' : '▼ 詳細設定（総ページ数・メモ・削除）を開く'}
              </Text>
            </TouchableOpacity>

            {showAdvancedBookOptions && (
              <View style={{ marginTop: 4 }}>
                <View style={styles.dateTwoCol}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>総ページ数（目安）</Text>
                    <TextInput
                      value={bookTotalAmount}
                      onChangeText={setBookTotalAmount}
                      keyboardType="numeric"
                      placeholder="100"
                      placeholderTextColor="#94A3B8"
                      style={[styles.input, isDarkTheme && styles.inputDark]}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>目標周回数</Text>
                    <TextInput
                      value={String(bookTargetLaps)}
                      onChangeText={(v) => setBookTargetLaps(Math.max(1, parseInt(v, 10) || 1))}
                      keyboardType="numeric"
                      placeholder="3"
                      placeholderTextColor="#94A3B8"
                      style={[styles.input, isDarkTheme && styles.inputDark]}
                    />
                  </View>
                </View>

                <Text style={styles.inputLabel}>メモ（任意）</Text>
                <TextInput
                  value={bookWeaknessMemo}
                  onChangeText={setBookWeaknessMemo}
                  placeholder="例: 例題を重点的に解く"
                  placeholderTextColor="#94A3B8"
                  style={[styles.input, isDarkTheme && styles.inputDark]}
                />
              </View>
            )}

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                onPress={() => setBookModalVisible(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelText}>キャンセル</Text>
              </TouchableOpacity>
              {editingBookId && (
                <TouchableOpacity
                  onPress={() => {
                    persistBooks(bookPlans.filter((b) => b.id !== editingBookId));
                    setBookModalVisible(false);
                  }}
                  style={[styles.modalCancelBtn, { borderColor: '#EF4444' }]}
                >
                  <Text style={[styles.modalCancelText, { color: '#EF4444' }]}>削除</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleSaveBook}
                style={styles.modalSaveBtn}
              >
                <Text style={styles.modalSaveText}>本棚に保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={isAddEventModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddEventModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, isDarkTheme && styles.cardDark]}>
            <Text style={[styles.modalTitle, isDarkTheme && styles.textLight]}>
              {editingCustomId ? 'カスタム予定を編集' : 'カスタム予定を追加'}
            </Text>

            <Text style={styles.inputLabel}>カテゴリ</Text>
            <View style={styles.subjectRow}>
              {CUSTOM_CATEGORY_OPTIONS.map((cat) => {
                const active = newEventCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setNewEventCategory(cat)}
                    style={[
                      styles.subjectChip,
                      active && { backgroundColor: getCustomCategoryColor(cat) },
                    ]}
                  >
                    <Text
                      style={[
                        styles.subjectChipText,
                        active && styles.subjectChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.inputLabel}>予定タイトル</Text>
            <TextInput
              value={newEventTitle}
              onChangeText={setNewEventTitle}
              placeholder="例: 第380回 TOEIC L&R 公開テスト / 編入模試"
              placeholderTextColor="#94A3B8"
              style={[styles.input, isDarkTheme && styles.inputDark]}
            />

            <View style={{ marginTop: 4 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ maxHeight: 34 }}
              >
                <TouchableOpacity
                  onPress={() => {
                    setNewEventTitle('TOEIC公開テスト');
                    setNewEventCategory('TOEIC');
                  }}
                  style={styles.presetChip}
                >
                  <Text style={styles.presetChipText}>＋ TOEIC受験日</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setNewEventTitle('編入模擬試験');
                    setNewEventCategory('模試・試験');
                  }}
                  style={styles.presetChip}
                >
                  <Text style={styles.presetChipText}>＋ 模試・試験</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setNewEventTitle('願書郵送締切');
                    setNewEventCategory('出願・手続き');
                  }}
                  style={styles.presetChip}
                >
                  <Text style={styles.presetChipText}>＋ 出願手続き</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>

            <Text style={styles.inputLabel}>日付 (YYYY-MM-DD)</Text>
            <TextInput
              value={newEventDate}
              onChangeText={setNewEventDate}
              placeholder="2026-12-03"
              placeholderTextColor="#94A3B8"
              style={[styles.input, isDarkTheme && styles.inputDark]}
            />

            <Text style={styles.inputLabel}>メモ（任意）</Text>
            <TextInput
              value={newEventMemo}
              onChangeText={setNewEventMemo}
              placeholder="例: 会場は〇〇大学、目標750点"
              placeholderTextColor="#94A3B8"
              style={[styles.input, isDarkTheme && styles.inputDark]}
            />

            <TouchableOpacity
              onPress={() => setNewEventPinned((prev) => !prev)}
              style={styles.modalPinToggleRow}
            >
              <Text style={[styles.modalPinToggleText, isDarkTheme && styles.textLight]}>
                {newEventPinned ? '📌 重要予定としてピン留めする（ON）' : '📌 重要予定としてピン留めする（OFF）'}
              </Text>
            </TouchableOpacity>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                onPress={() => setIsAddEventModalVisible(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSaveCustomEvent} style={styles.modalSaveBtn}>
                <Text style={styles.modalSaveText}>保存する</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = createAutoDarkStyleSheet(
  StyleSheet.create({
    container: { flex: 1 },
    content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 36, gap: 12 },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    heading: {
      marginTop: 6,
      color: '#172B3A',
      fontSize: 30,
      fontWeight: '800',
    },
    textLight: { color: '#F8FAFC' },
    textMuted: { color: '#94A3B8' },
    addHeaderBtn: {
      backgroundColor: '#0D9488',
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 10,
    },
    addHeaderBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
    summaryStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FFFFFF',
      borderRadius: 12,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: '#E2E8F0',
    },
    cardDark: { backgroundColor: '#1E293B', borderColor: '#334155' },
    summaryItem: { flex: 1, alignItems: 'center' },
    summaryNum: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
    summaryLabel: { fontSize: 11, color: '#64748B', marginTop: 1 },
    summaryDivider: { width: 1, height: 24, backgroundColor: '#E2E8F0' },
    calendarCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: '#E2E8F0',
    },
    monthHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    monthNavBtn: { paddingHorizontal: 12, paddingVertical: 6 },
    monthNavText: { fontSize: 15, fontWeight: '700', color: '#334155' },
    monthTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
    legendRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginBottom: 8,
      paddingVertical: 4,
      backgroundColor: '#F8FAFC',
      borderRadius: 8,
    },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    legendDot: { width: 7, height: 7, borderRadius: 4 },
    legendText: { fontSize: 10, color: '#475569', fontWeight: '600' },
    weekRow: { flexDirection: 'row', marginBottom: 4 },
    weekLabel: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#64748B' },
    daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    dayCell: {
      width: '14.285%',
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 8,
      paddingVertical: 2,
    },
    dayCellToday: { borderWidth: 1.5, borderColor: '#0D9488' },
    dayCellSelectedLight: {
      backgroundColor: '#F0FDFA',
      borderWidth: 2,
      borderColor: '#0D9488',
    },
    dayCellSelectedDark: { backgroundColor: '#0F172A' },
    dayNumber: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
    dotRow: { flexDirection: 'row', gap: 2, marginTop: 2, height: 6 },
    eventDot: { width: 5, height: 5, borderRadius: 3 },
    studySpanBar: { width: '72%', height: 2.5, borderRadius: 2, marginTop: 2 },
    selectedDayBox: {
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: '#E2E8F0',
    },
    selectedDayHeader: { fontSize: 13, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
    emptySmallText: { fontSize: 12, color: '#64748B', lineHeight: 18 },
    dayEventRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    eventBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
    eventBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
    dayEventTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    dayEventSub: { fontSize: 11, color: '#64748B' },
    activeBookBanner: {
      backgroundColor: '#F0FDFA',
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: '#CCFBF1',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    activeBookBannerDark: {
      backgroundColor: '#0F292A',
      borderColor: '#115E59',
    },
    activeBookBannerText: { fontSize: 11, color: '#0F766E', fontWeight: '600' },
    quickAddBtn: {
      backgroundColor: '#CCFBF1',
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: '#5EEAD4',
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickAddBtnDark: {
      backgroundColor: '#115E59',
      borderColor: '#2DD4BF',
    },
    quickAddBtnText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#0F766E',
    },
    subSegmentBar: {
      flexDirection: 'row',
      backgroundColor: '#E2E8F0',
      borderRadius: 11,
      padding: 3,
      marginRight: 52,
    },
    subSegmentBtn: {
      flex: 1,
      paddingVertical: 8,
      alignItems: 'center',
      borderRadius: 8,
    },
    subSegmentBtnActiveLight: { backgroundColor: '#0D9488' },
    subSegmentBtnActiveDark: { backgroundColor: '#0F172A' },
    subSegmentText: { fontSize: 12, fontWeight: '700', color: '#475569' },
    subSegmentTextActive: { color: '#FFFFFF' },
    sectionCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: '#E2E8F0',
      gap: 10,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
    linkText: { fontSize: 12, fontWeight: '700', color: '#0D9488' },
    timelineRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#F8FAFC',
      borderRadius: 10,
      padding: 10,
      gap: 10,
    },
    timelineStripe: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
    timelineTopRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
    timelineDate: { fontSize: 12, fontWeight: '800', color: '#475569' },
    timelineTitle: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
    timelineSub: { fontSize: 11, color: '#64748B', marginTop: 1 },
    daysLeftPill: {
      backgroundColor: '#E2E8F0',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
    },
    daysLeftNum: { fontSize: 11, fontWeight: '800', color: '#1E293B' },
    smallPrimaryBtn: {
      backgroundColor: '#0D9488',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 7,
    },
    smallPrimaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
    bookPlanCard: {
      backgroundColor: '#F8FAFC',
      borderRadius: 11,
      padding: 11,
      borderWidth: 1,
      borderColor: '#E2E8F0',
      gap: 6,
    },
    bookPlanTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    subjectTag: {
      backgroundColor: '#CCFBF1',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 6,
    },
    subjectTagText: { fontSize: 11, fontWeight: '800', color: '#0F766E' },
    bookPeriodText: { fontSize: 11, fontWeight: '700', color: '#475569' },
    bookPlanTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
    bookPlanTitleNew: { fontSize: 17, fontWeight: '800', color: '#0F172A', flex: 1, marginRight: 8 },
    bookPlanMemo: { fontSize: 12, color: '#64748B' },
    progressTrack: {
      height: 7,
      backgroundColor: '#E2E8F0',
      borderRadius: 4,
      overflow: 'hidden',
      marginTop: 2,
    },
    progressFill: { height: '100%', backgroundColor: '#0D9488' },
    progressTrackThick: {
      height: 8,
      backgroundColor: '#E2E8F0',
      borderRadius: 4,
      overflow: 'hidden',
      marginTop: 2,
    },
    stepperBtnPill: {
      backgroundColor: '#E2E8F0',
      paddingHorizontal: 10,
      height: 35,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 18,
    },
    stepperBtnPillText: { fontSize: 13, fontWeight: '800', color: '#1E293B' },
    stepperBtnPrimaryPill: {
      backgroundColor: '#0D9488',
      paddingHorizontal: 12,
      height: 35,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 18,
    },
    stepperBtnPrimaryPillText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
    bookPlanFooterRowWithDivider: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 8,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: '#E2E8F0',
    },
    bookPlanMiddleSection: {
      marginTop: 4,
      marginBottom: 4,
    },

    bookPlanFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 2,
    },
    progressLabel: { fontSize: 11, fontWeight: '700', color: '#334155' },
    bookActionRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    stepBtn: {
      backgroundColor: '#E2E8F0',
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 5,
    },
    stepBtnText: { fontSize: 11, fontWeight: '700', color: '#1E293B' },
    editTextBtn: { paddingHorizontal: 4, paddingVertical: 3 },
    editTextBtnLabel: { fontSize: 11, fontWeight: '700', color: '#0D9488' },
    catalogToggleBtn: {
      marginTop: 4,
      paddingVertical: 10,
      alignItems: 'center',
      borderRadius: 9,
      backgroundColor: '#F1F5F9',
    },
    catalogToggleText: { fontSize: 12, fontWeight: '700', color: '#334155' },
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.55)',
      justifyContent: 'center',
      padding: 18,
    },
    modalCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: 16,
      padding: 16,
      gap: 8,
    },
    modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 2 },
    inputLabel: { fontSize: 11, fontWeight: '700', color: '#475569', marginTop: 4 },
    subjectRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    subjectChip: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: '#F1F5F9',
    },
    subjectChipActive: { backgroundColor: '#0D9488' },
    subjectChipText: { fontSize: 12, fontWeight: '700', color: '#475569' },
    subjectChipTextActive: { color: '#FFFFFF' },
    input: {
      borderWidth: 1,
      borderColor: '#CBD5E1',
      borderRadius: 9,
      paddingHorizontal: 10,
      paddingVertical: 8,
      fontSize: 13,
      color: '#0F172A',
      backgroundColor: '#FFFFFF',
    },
    inputDark: { backgroundColor: '#0F172A', borderColor: '#475569', color: '#F8FAFC' },
    presetChip: {
      backgroundColor: '#F0FDFA',
      borderWidth: 1,
      borderColor: '#99F6E4',
      borderRadius: 7,
      paddingHorizontal: 8,
      paddingVertical: 4,
      marginRight: 6,
      maxWidth: 180,
    },
    presetChipText: { fontSize: 11, color: '#0F766E', fontWeight: '600' },
    dateTwoCol: { flexDirection: 'row', gap: 8 },
    modalBtnRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
    modalCancelBtn: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: 9,
      backgroundColor: '#F1F5F9',
      alignItems: 'center',
    },
    modalCancelText: { fontSize: 13, fontWeight: '700', color: '#475569' },
    modalSaveBtn: {
      flex: 2,
      paddingVertical: 11,
      borderRadius: 9,
      backgroundColor: '#0D9488',
      alignItems: 'center',
    },
    modalSaveText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
    pinnedBannerContainer: {
      backgroundColor: '#FFFBEB',
      borderRadius: 12,
      padding: 10,
      borderWidth: 1,
      borderColor: '#FDE68A',
      gap: 8,
    },
    pinnedHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    pinnedHeaderTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: '#92400E',
    },
    pinnedHeaderSub: {
      fontSize: 10,
      fontWeight: '700',
      color: '#B45309',
    },
    pinnedCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: 10,
      padding: 10,
      width: 170,
      borderWidth: 1,
      borderColor: '#FCD34D',
      gap: 4,
    },
    pinnedCardDark: {
      backgroundColor: '#0F172A',
      borderColor: '#D97706',
    },
    pinnedCardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    pinnedCardDate: {
      fontSize: 10,
      fontWeight: '700',
      color: '#64748B',
    },
    pinnedCardTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: '#0F172A',
    },
    pinnedCountdownRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 4,
      marginTop: 2,
    },
    pinnedCountdownLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: '#B45309',
    },
    pinnedCountdownNum: {
      fontSize: 15,
      fontWeight: '900',
      color: '#D97706',
    },
    pinnedEmptyBanner: {
      backgroundColor: '#F8FAFC',
      borderRadius: 10,
      padding: 10,
      borderWidth: 1,
      borderColor: '#E2E8F0',
      alignItems: 'center',
    },
    pinnedEmptyText: {
      fontSize: 11,
      color: '#64748B',
      textAlign: 'center',
    },
    pinButton: {
      width: 28,
      height: 28,
      borderRadius: 6,
      backgroundColor: '#F1F5F9',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: '#CBD5E1',
    },
    pinButtonActive: {
      backgroundColor: '#FEF3C7',
      borderColor: '#F59E0B',
    },
    pinButtonText: {
      fontSize: 12,
      opacity: 0.4,
    },
    pinButtonTextActive: {
      opacity: 1,
    },
    modalPinToggleRow: {
      backgroundColor: '#FFFBEB',
      borderWidth: 1,
      borderColor: '#FDE68A',
      paddingVertical: 8,
      paddingHorizontal: 10,
      borderRadius: 8,
      marginTop: 4,
    },
    modalPinToggleText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#92400E',
    },
    filterRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginTop: 2,
      marginBottom: 2,
    },
    filterChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: '#F1F5F9',
      borderWidth: 1,
      borderColor: '#E2E8F0',
    },
    filterChipDark: {
      backgroundColor: '#0F172A',
      borderColor: '#334155',
    },
    filterChipActive: {
      backgroundColor: '#0D9488',
      borderColor: '#0D9488',
    },
    filterChipText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#475569',
    },
    filterChipTextDark: {
      color: '#94A3B8',
    },
    filterChipTextActive: {
      color: '#FFFFFF',
    },
    // 追加の参考書計画サマリー＆カード用スタイル（ダークモード対応・横並び・2段配置用）
    summaryCardBox: {
      backgroundColor: '#F8FAFC',
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: '#E2E8F0',
      gap: 8,
    },
    summaryCardBoxDark: {
      backgroundColor: '#1E293B',
      borderColor: '#334155',
    },
    summaryCardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    summaryCardTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: '#0F172A',
    },
    summaryOverallBadge: {
      flexDirection: 'row',
      alignItems: 'baseline',
    },
    summaryOverallLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: '#475569',
    },
    summaryOverallValText: {
      fontSize: 15,
      fontWeight: '900',
      color: '#0D9488',
    },
    subjectSummaryGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    subjectSummaryItem: {
      flex: 1,
      minWidth: '30%',
      backgroundColor: '#FFFFFF',
      borderRadius: 8,
      padding: 8,
      borderWidth: 1,
      borderColor: '#E2E8F0',
      gap: 4,
    },
    subjectSummaryItemDark: {
      backgroundColor: '#0F172A',
      borderColor: '#334155',
    },
    subjectSummaryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    subjectSummaryName: {
      fontSize: 11,
      fontWeight: '800',
      color: '#0F172A',
    },
    subjectSummaryCount: {
      fontSize: 10,
      fontWeight: '700',
      color: '#64748B',
    },
    miniTrack: {
      height: 5,
      backgroundColor: '#E2E8F0',
      borderRadius: 3,
      overflow: 'hidden',
    },
    miniTrackDark: {
      backgroundColor: '#334155',
    },
    miniFill: {
      height: '100%',
      backgroundColor: '#0D9488',
    },
    subjectSummaryPct: {
      fontSize: 10,
      fontWeight: '700',
      color: '#475569',
      textAlign: 'right',
    },
    bookPlanCardDark: {
      backgroundColor: '#1E293B',
      borderColor: '#334155',
    },
    bookPlanTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    bookPlanTopLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flex: 1,
      flexWrap: 'wrap',
    },
    bookPlanTopRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    subjectTagDark: {
      backgroundColor: '#0F766E',
    },
    subjectTagTextDark: {
      color: '#F8FAFC',
    },
    lapBadge: {
      backgroundColor: '#F1F5F9',
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
    },
    lapBadgeDark: {
      backgroundColor: '#334155',
    },
    behindBadge: {
      backgroundColor: '#FEF2F2',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
    },
    behindBadgeText: {
      fontSize: 10,
      fontWeight: '800',
      color: '#DC2626',
    },
    normaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#F8FAFC',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
    },
    normaRowDark: {
      backgroundColor: '#0F172A',
    },
    normaText: {
      fontSize: 11,
      color: '#334155',
      fontWeight: '600',
    },
    normaSubText: {
      fontSize: 11,
      color: '#64748B',
      fontWeight: '600',
    },
    weaknessBox: {
      backgroundColor: '#FEF3C7',
      borderRadius: 6,
      padding: 6,
      gap: 2,
      borderWidth: 1,
      borderColor: '#FDE68A',
    },
    weaknessBoxDark: {
      backgroundColor: '#1E293B',
      borderColor: '#D97706',
    },
    weaknessLabel: {
      fontSize: 11,
      fontWeight: '800',
      color: '#92400E',
    },
    weaknessInput: {
      fontSize: 12,
      color: '#0F172A',
      paddingVertical: 2,
      paddingHorizontal: 4,
      backgroundColor: '#FFFFFF',
      borderRadius: 4,
      borderWidth: 1,
      borderColor: '#FCD34D',
    },
    subjectMiniChip: {
      backgroundColor: '#F1F5F9',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: '#E2E8F0',
    },
    subjectMiniChipDark: {
      backgroundColor: '#1E293B',
      borderColor: '#334155',
    },
    subjectMiniChipText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#334155',
    },
    lapBadgeCustom: {
      backgroundColor: '#F1F5F9',
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: '#E2E8F0',
    },
    lapBadgeCustomDark: {
      backgroundColor: '#1E293B',
      borderColor: '#334155',
    },
    lapBadgeCustomText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#0284C7',
    },
    dateBadgeCompact: {
      backgroundColor: '#F1F5F9',
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: '#CBD5E1',
    },
    dateBadgeCompactText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#475569',
    },
    dateBadgeCompleted: {
      backgroundColor: '#ECFDF5',
      borderColor: '#A7F3D0',
    },
    dateBadgeCompletedText: {
      color: '#059669',
      fontWeight: '800',
    },
    dateBadgeOverdue: {
      backgroundColor: '#FEF2F2',
      borderColor: '#FECACA',
    },
    dateBadgeOverdueText: {
      color: '#DC2626',
      fontWeight: '800',
    },
    progressTextRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    progressCurrentText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#1E293B',
    },
    targetPaceText: {
      fontSize: 11,
      fontWeight: '600',
      color: '#64748B',
    },
    bookPlanFooterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 2,
    },
    weaknessMemoText: {
      fontSize: 12,
      color: '#D97706',
      fontWeight: '700',
    },
    addWeaknessLinkBtn: {
      paddingVertical: 2,
    },
    addWeaknessLinkText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#0D9488',
    },
    advanceLapMainBtn: {
      backgroundColor: '#0D9488',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
    },
    advanceLapMainBtnText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    advanceLapBtnText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    completedLapBadge: {
      backgroundColor: '#059669',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
      alignSelf: 'flex-start',
    },
    completedLapBadgeText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    stepperBtn: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
      backgroundColor: '#F1F5F9',
      borderWidth: 1,
      borderColor: '#CBD5E1',
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepperBtnDark: {
      backgroundColor: '#334155',
      borderColor: '#475569',
    },
    stepperBtnDisabled: {
      opacity: 0.4,
      backgroundColor: '#F8FAFC',
      borderColor: '#E2E8F0',
    },
    stepperBtnDisabledDark: {
      opacity: 0.3,
      backgroundColor: '#1E293B',
      borderColor: '#334155',
    },
    stepperBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: '#334155',
    },
    textDisabled: {
      color: '#94A3B8',
    },
    stepperBtnPrimary: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
      backgroundColor: '#F1F5F9',
      borderWidth: 1,
      borderColor: '#CBD5E1',
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepperBtnPrimaryDark: {
      backgroundColor: '#334155',
      borderColor: '#475569',
    },
    stepperBtnPrimaryText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#0F172A',
    },
    stepBtnDark: {
      backgroundColor: '#334155',
    },
    catalogToggleBtnDark: {
      backgroundColor: '#1E293B',
    },
  }),
);
