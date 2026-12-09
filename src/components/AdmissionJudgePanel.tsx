import { createAutoDarkStyleSheet } from '../hooks/createAutoDarkStyleSheet';
import { useAutoTimeTheme } from '../hooks/useAutoTimeTheme';
import React, { useEffect, useMemo, useState } from 'react';
import { JudgeCriteriaModal } from './JudgeCriteriaModal';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  EnglishPolicy,
  resolveCourseAdjustment,
  UniTier,
} from '../utils/courseAdmissionEvaluator';

import { deduplicateExperiences } from '../data/experienceUtils';
import zenpenArticles from '../data/zenpenArticles.json';
import noteArticles from '../data/noteArticles.json';
import onlineHennyuArticles from '../data/onlineHennyuArticles.json';
import otherArticles from '../data/otherArticles.json';



export interface TargetUniversityItem {
  university: string;
  faculty?: string;
}

export interface UserAcademicProfile {
  toeic: string;        // 例: "785"
  rank: string;         // 例: "4"
  classSize: string;    // 例: "40"
  gpaAverage: string;   // 例: "86.5" (100点満点個人平均)
  studyHours: string;   // 例: "650"
}

const UNIVERSITY_SCHEDULES_SAFE: any[] = [];

const STORAGE_KEY = 'hennyu_academic_profile_v1';
const FACULTIES_STORAGE_KEY = 'HENNYU_TARGET_FACULTIES_V1';

const rawBenchmarkArticles: any[] = [
  ...(Array.isArray(zenpenArticles) ? zenpenArticles.map(a => ({ ...a, source: a.source || 'ZENPEN' })) : []),
  ...(Array.isArray(noteArticles) ? noteArticles.map(a => ({ ...a, source: a.source || 'note' })) : []),
  ...(Array.isArray(onlineHennyuArticles) ? onlineHennyuArticles.map(a => ({ ...a, source: a.source || 'オンライン編入学院' })) : []),
  ...(Array.isArray(otherArticles) ? otherArticles.map(a => ({ ...a, source: a.source || 'その他' })) : []),
];
const ALL_BENCHMARK_ARTICLES: any[] = deduplicateExperiences(rawBenchmarkArticles);

const applyUniversityStrictness = (
  univName: string,
  rawScore: number,
  courseDifficultyOffset: number
): number => {
  const name = univName || '';
  const sTier = /東京大学|京都大学|東京工業大学|東京科学大学|大阪大学|一橋大学/;
  const aPlusTier = /東北大学|名古屋大学|九州大学|北海道大学|神戸大学/;
  const aTier = /筑波大学|千葉大学|横浜国立大学|東京農工大学|電気通信大学|東京都立大学|大阪公立大学|大阪府立大学|大阪市立大学|お茶の水女子大学|奈良女子大学|東京外国語大学|滋賀大学|京都工芸繊維大学|早稲田大学|慶應義塾大学/;
  const bTier = /金沢大学|岡山大学|広島大学|熊本大学|新潟大学|信州大学|静岡大学|岐阜大学|三重大学|名古屋工業大学|九州工業大学|長岡技術科学大学|豊橋技術科学大学|埼玉大学|宇都宮大学|群馬大学|茨城大学|富山大学|福井大学|山梨大学|山口大学|徳島大学|香川大学|愛媛大学|高知大学|鹿児島大学|立命館大学/;

  let penalty = 0;
  if (sTier.test(name)) {
    penalty = 15;
  } else if (aPlusTier.test(name)) {
    penalty = 12;
  } else if (aTier.test(name)) {
    penalty = 9;
  } else if (bTier.test(name)) {
    penalty = 5;
  }

  return Math.max(10, Math.min(100, Math.round(rawScore - penalty - courseDifficultyOffset)));
};

interface ExamSpec {
  tier: UniTier;
  englishPolicy: EnglishPolicy;
  policyNote: string;
  maxScoreCap: number;
}

/** 登録全74校（国立65・公立2・私立7）の個別募集要項検証に基づく判定スペック */
const getUniversityExamSpec = (uniName: string): ExamSpec => {
  const name = uniName || '';

  // --- S Tier（旧帝大・東京科学大・一橋・慶應SFC） ---
  if (/一橋大学|慶應義塾大学/.test(name)) {
    return {
      tier: 'S',
      englishPolicy: 'NEW_ORAL_SCREENING',
      policyNote: '書類・小論文・口述選抜（英語資格必須・S判定上限あり）',
      maxScoreCap: 79,
    };
  }

  if (/東京大学|京都大学|東京科学大学|東京工業大学/.test(name)) {
    return {
      tier: 'S',
      englishPolicy: 'WRITTEN_ENGLISH',
      policyNote: '募集要項：独自英語筆記またはTOEFL iBT必須（当日筆記重視）',
      maxScoreCap: 94,
    };
  }

  if (/大阪大学/.test(name)) {
    return {
      tier: 'S',
      englishPolicy: 'TOEIC_REQUIRED',
      policyNote: '募集要項：TOEIC公開テスト(IP不可)またはTOEFL iBT必須',
      maxScoreCap: 96,
    };
  }

  // --- A_PLUS Tier（地方旧帝大・神戸大） ---
  if (/東北大学|名古屋大学|九州大学|北海道大学|神戸大学/.test(name)) {
    return {
      tier: 'A_PLUS',
      englishPolicy: 'TOEIC_REQUIRED',
      policyNote: '募集要項：TOEIC/TOEFLスコア換算＋数学・専門筆記',
      maxScoreCap: 97,
    };
  }

  // --- A Tier（難関国立・上位公立・女子大・早稲田） ---
  if (/東京農工大学|東京外国語大学|お茶の水女子大学|奈良女子大学|早稲田大学/.test(name)) {
    return {
      tier: 'A',
      englishPolicy: 'WRITTEN_ENGLISH',
      policyNote: '募集要項：独自英語筆記重視型（奈良女工・農工大農等はTOEIC型）',
      maxScoreCap: 96,
    };
  }

  if (/電気通信大学|京都工芸繊維大学/.test(name)) {
    return {
      tier: 'A',
      englishPolicy: 'TOEIC_REQUIRED',
      policyNote: '要項：推薦(口頭試問中心)／学力(TOEIC＋数学・専門筆記)の二本立て',
      maxScoreCap: 98,
    };
  }

  if (/筑波大学|横浜国立大学|千葉大学|大阪公立大学|大阪府立大学|東京都立大学|滋賀大学/.test(name)) {
    return {
      tier: 'A',
      englishPolicy: 'TOEIC_REQUIRED',
      policyNote: '募集要項：TOEIC/外部英語スコア利用（学科別筆記・面接）',
      maxScoreCap: 98,
    };
  }

  // --- B Tier（地方国立大・技科大・地方工繊大） ---
  // 独自英語筆記試験を課す地方国立大（弘前・和歌山・島根・名工大・岡山・新潟・熊本・信州・静岡・福井・山梨）
  if (/名古屋工業大学|岡山大学|新潟大学|熊本大学|信州大学|静岡大学|福井大学|山梨大学|弘前大学|和歌山大学|島根大学/.test(name)) {
    return {
      tier: 'B',
      englishPolicy: 'WRITTEN_ENGLISH',
      policyNote: '募集要項：独自英語筆記または学科別英語試験型',
      maxScoreCap: 98,
    };
  }

  // 推薦(英語筆記なし)と学力(英語・数学・専門筆記)の二本立て校
  if (/長岡技術科学大学|豊橋技術科学大学|室蘭工業大学|北見工業大学/.test(name)) {
    return {
      tier: 'B',
      englishPolicy: 'TOEIC_REQUIRED',
      policyNote: '要項：推薦(面接・口頭試問中心)／学力(英語・数学・専門)の二本立て',
      maxScoreCap: 99,
    };
  }

  // 小論文・専門・面接・実技中心（TOEIC必須ではない国立大）
  if (/帯広畜産大学|鳥取大学|鹿屋体育大学|愛知教育大学/.test(name)) {
    return {
      tier: 'B',
      englishPolicy: 'NEW_ORAL_SCREENING',
      policyNote: '募集要項：専門筆記・小論文・面接/実技重視型',
      maxScoreCap: 99,
    };
  }

  // TOEIC/TOEFLスコア提出型または学科別試験の地方国立大（富山・山口を含む）
  if (/広島大学|金沢大学|埼玉大学|宇都宮大学|群馬大学|茨城大学|富山大学|岐阜大学|三重大学|山口大学|徳島大学|香川大学|愛媛大学|高知大学|九州工業大学|佐賀大学|長崎大学|大分大学|宮崎大学|鹿児島大学|琉球大学|岩手大学|秋田大学|山形大学|福島大学|東京海洋大学/.test(name)) {
    return {
      tier: 'B',
      englishPolicy: 'TOEIC_REQUIRED',
      policyNote: '募集要項：TOEIC/外部英語スコア提出型（学科別筆記・面接）',
      maxScoreCap: 98,
    };
  }

  // --- C Tier（私立7校：立命館のみ独自英語筆記型、他6校は書類・基礎学力・面接型） ---
  if (/立命館大学/.test(name)) {
    return {
      tier: 'C',
      englishPolicy: 'WRITTEN_ENGLISH',
      policyNote: '私立難関枠：当日英語筆記＋数学・専門筆記試験型',
      maxScoreCap: 98,
    };
  }

  return {
    tier: 'C',
    englishPolicy: 'TOEIC_REQUIRED',
    policyNote: '私立編入枠：書類・基礎学力・面接重視型（推薦/一般併願可）',
    maxScoreCap: 100,
  };
};

interface UniBenchmark {
  tier: UniTier;
  englishPolicy: EnglishPolicy;
  policyNote: string;
  maxScoreCap: number;
  baseToeic: number;
  medianToeic: number;
  basePercentile: number;
  baseAverage: number;
  baseHours: number;
  weights: {
    toeic: number;
    rank: number;
    average: number;
    hours: number;
  };
  sampleCount: number;
}

const TIER_PRESETS: Record<
  UniTier,
  Omit<UniBenchmark, 'sampleCount' | 'medianToeic' | 'englishPolicy' | 'policyNote' | 'maxScoreCap'>
> = {
  S: {
    tier: 'S',
    baseToeic: 790,
    basePercentile: 8,
    baseAverage: 89,
    baseHours: 1200,
    weights: { toeic: 0.34, rank: 0.14, average: 0.14, hours: 0.38 },
  },
  A_PLUS: {
    tier: 'A_PLUS',
    baseToeic: 740,
    basePercentile: 14,
    baseAverage: 86,
    baseHours: 950,
    weights: { toeic: 0.34, rank: 0.18, average: 0.16, hours: 0.32 },
  },
  A: {
    tier: 'A',
    baseToeic: 690,
    basePercentile: 20,
    baseAverage: 83,
    baseHours: 800,
    weights: { toeic: 0.32, rank: 0.22, average: 0.18, hours: 0.28 },
  },
  B: {
    tier: 'B',
    baseToeic: 630,
    basePercentile: 30,
    baseAverage: 79,
    baseHours: 600,
    weights: { toeic: 0.26, rank: 0.26, average: 0.22, hours: 0.26 },
  },
  C: {
    tier: 'C',
    baseToeic: 560,
    basePercentile: 42,
    baseAverage: 75,
    baseHours: 450,
    weights: { toeic: 0.20, rank: 0.34, average: 0.26, hours: 0.20 },
  },
};

function buildUniversityBenchmark(
  university: string,
  facultyOrCourse: string
): UniBenchmark {
  const spec = getUniversityExamSpec(university);
  const preset = TIER_PRESETS[spec.tier];
  const courseAdj = resolveCourseAdjustment(university, facultyOrCourse);
  const effectivePolicy = courseAdj.englishPolicyOverride ?? spec.englishPolicy;

  let weights = courseAdj.weightsOverride ? { ...courseAdj.weightsOverride } : { ...preset.weights };
  if (!courseAdj.weightsOverride) {
    if (effectivePolicy === 'WRITTEN_ENGLISH') {
      weights = {
        toeic: 0.14,
        rank: weights.rank + 0.04,
        average: weights.average + 0.04,
        hours: weights.hours + 0.12,
      };
    } else if (effectivePolicy === 'NEW_ORAL_SCREENING') {
      weights = {
        toeic: 0.30,
        rank: 0.24,
        average: 0.22,
        hours: 0.24,
      };
    }
  }

  const scores = ALL_BENCHMARK_ARTICLES
    .filter(
      (a) =>
        a?.university === university &&
        a?.isPassed !== false &&
        typeof a?.toeicScore === 'number' &&
        a.toeicScore >= 400 &&
        a.toeicScore <= 990
    )
    .map((a) => a.toeicScore as number)
    .sort((a, b) => a - b);

  // コース固有の基準TOEICや頭打ち上限がある場合は優先反映
  const courseBaseToeic = courseAdj.minToeicForA
    ? courseAdj.minToeicForA
    : Math.round((preset.baseToeic + courseAdj.difficultyOffset * 6) / 5) * 5;

  if (scores.length < 4) {
    return {
      ...preset,
      weights,
      englishPolicy: effectivePolicy,
      policyNote: courseAdj.courseBadgeText || spec.policyNote,
      maxScoreCap: Math.min(spec.maxScoreCap, 92),
      baseToeic: courseAdj.toeicFullScoreCap
        ? Math.min(courseBaseToeic, courseAdj.toeicFullScoreCap)
        : courseBaseToeic,
      medianToeic: courseBaseToeic + 40,
      sampleCount: scores.length,
    };
  }

  const q1Score = scores[Math.floor(scores.length * 0.25)];
  const medianScore = scores[Math.floor(scores.length * 0.5)];
  const clampedQ1 = Math.max(
    courseBaseToeic - 60,
    Math.min(courseBaseToeic + 110, q1Score)
  );
  let blendedBaseToeic = Math.round((clampedQ1 * 0.65 + courseBaseToeic * 0.35) / 5) * 5;
  if (courseAdj.toeicFullScoreCap) {
    blendedBaseToeic = Math.min(blendedBaseToeic, courseAdj.toeicFullScoreCap);
  }
  const safeMedianToeic = Math.max(
    blendedBaseToeic + 20,
    Math.round(medianScore / 5) * 5
  );

  return {
    ...preset,
    weights,
    englishPolicy: effectivePolicy,
    policyNote: courseAdj.courseBadgeText || spec.policyNote,
    maxScoreCap: spec.maxScoreCap,
    baseToeic: blendedBaseToeic,
    medianToeic: safeMedianToeic,
    sampleCount: scores.length,
  };
}

interface JudgmentResult {
  grade: 'S' | 'A' | 'B' | 'C' | 'D' | 'E';
  score: number;
  color: string;
  bgColor: string;
  borderColor: string;
  label: string;
  advice: string;
  courseNote: string;
  benchmark: UniBenchmark;
}

const darkGradeColors: Record<JudgmentResult['grade'], { color: string; bgColor: string; borderColor: string }> = {
  S: { color: '#60A5FA', bgColor: '#1E3A8A', borderColor: '#3B82F6' },
  A: { color: '#34D399', bgColor: '#064E3B', borderColor: '#10B981' },
  B: { color: '#38BDF8', bgColor: '#0C4A6E', borderColor: '#0EA5E9' },
  C: { color: '#FBBF24', bgColor: '#78350F', borderColor: '#F59E0B' },
  D: { color: '#FB923C', bgColor: '#7C2D12', borderColor: '#F97316' },
  E: { color: '#F87171', bgColor: '#7F1D1D', borderColor: '#EF4444' },
};

const getJudgmentColors = (result: JudgmentResult, isDark: boolean) => {
  const override = darkGradeColors[result.grade];
  if (isDark) {
    if (override) return override;
  }
  return {
    color: result.color,
    bgColor: result.bgColor,
    borderColor: override ? override.borderColor : result.borderColor,
  };
};


function evaluateJudgment(
  uni: string,
  facultyOrCourse: string,
  profile: UserAcademicProfile
): JudgmentResult {
  const courseAdj = resolveCourseAdjustment(uni, facultyOrCourse);
  const bm = buildUniversityBenchmark(uni, facultyOrCourse);

  const toeicVal = Number(profile.toeic);
  const rankVal = Number(profile.rank);
  const classVal = Number(profile.classSize) || 40;
  const avgVal = Number(profile.gpaAverage);
  const hoursVal = Number(profile.studyHours);

  let weightedSum = 0;
  let activeWeight = 0;
  const gaps: { priority: number; text: string }[] = [];

  if (bm.weights.toeic > 0 && profile.toeic !== '' && !Number.isNaN(toeicVal) && toeicVal >= 200 && toeicVal <= 990) {
    // 頭打ち校（室蘭500・茨城700・岐阜730など）は上限スコアで満点換算
    const effectiveToeic = courseAdj.toeicFullScoreCap
      ? Math.min(toeicVal, courseAdj.toeicFullScoreCap)
      : toeicVal;
    const diff = effectiveToeic - bm.baseToeic;
    const s = Math.max(15, Math.min(98, 70 + diff * 0.22));
    weightedSum += s * bm.weights.toeic;
    activeWeight += bm.weights.toeic;
    if (diff < 0 && bm.englishPolicy !== 'WRITTEN_ENGLISH') {
      gaps.push({
        priority: Math.abs(diff) * 0.32,
        text: `TOEICあと+${Math.ceil(Math.abs(diff) / 5) * 5}点(目安${bm.baseToeic})`,
      });
    }
  }

  if (profile.rank !== '' && !Number.isNaN(rankVal) && rankVal >= 1 && classVal >= rankVal) {
    const percentile = (rankVal / classVal) * 100;
    const diffPct = bm.basePercentile - percentile;
    const s = Math.max(20, Math.min(98, 70 + diffPct * 1.1));
    weightedSum += s * bm.weights.rank;
    activeWeight += bm.weights.rank;
    if (diffPct < -4) {
      const targetRank = Math.max(1, Math.round((bm.basePercentile / 100) * classVal));
      gaps.push({
        priority: Math.abs(diffPct),
        text: `席次目安 ${targetRank}位以内`,
      });
    }
  }

  if (profile.gpaAverage !== '' && !Number.isNaN(avgVal) && avgVal >= 40 && avgVal <= 100) {
    const diffAvg = avgVal - bm.baseAverage;
    const s = Math.max(20, Math.min(98, 70 + diffAvg * 2.2));
    weightedSum += s * bm.weights.average;
    activeWeight += bm.weights.average;
    if (diffAvg < -1) {
      gaps.push({
        priority: Math.abs(diffAvg) * 2,
        text: `平均点あと+${Math.abs(diffAvg).toFixed(1)}点`,
      });
    }
  }

  if (profile.studyHours !== '' && !Number.isNaN(hoursVal) && hoursVal >= 0) {
    const ratio = hoursVal / bm.baseHours;
    const s =
      ratio >= 1
        ? Math.min(98, 74 + (ratio - 1) * 26)
        : Math.max(15, 24 + ratio * 50);
    weightedSum += s * bm.weights.hours;
    activeWeight += bm.weights.hours;
    if (hoursVal < bm.baseHours) {
      gaps.push({
        priority: ((bm.baseHours - hoursVal) / bm.baseHours) * 35,
        text: `演習あと${Math.round(bm.baseHours - hoursVal)}h`,
      });
    }
  }

  const rawScore = activeWeight > 0 ? weightedSum / activeWeight : 50;
  // 大学難易度補正 + コース別倍率/難易度オフセット + 不確実性キャップを適用
  const strictAdjusted = applyUniversityStrictness(
    uni,
    rawScore + 8,
    courseAdj.difficultyOffset
  );
  let finalScore = Math.max(10, Math.min(bm.maxScoreCap, strictAdjusted));

  // TOEFL必須コース（京大情報など）はスコア上限を79pt(B判定上限)に抑制し警告表示
  if (courseAdj.toeflRequired) {
    finalScore = Math.min(finalScore, 79);
  }

  let grade: JudgmentResult['grade'] = 'C';
  let color = '#B45309';
  let bgColor = '#FEF3C7';
  let borderColor = '#FCD34D';
  let label = 'あと一歩';

  if (finalScore >= 95) {
    grade = 'S';
    color = '#1D4ED8';
    bgColor = '#EFF6FF';
    borderColor = '#93C5FD';
    label = '合格最有力';
  } else if (finalScore >= 81) {
    grade = 'A';
    color = '#059669';
    bgColor = '#ECFDF5';
    borderColor = '#A7F3D0';
    label = '合格有力';
  } else if (finalScore >= 67) {
    grade = 'B';
    color = '#0284C7';
    bgColor = '#F0F9FF';
    borderColor = '#BAE6FD';
    label = '合格圏';
  } else if (finalScore >= 53) {
    grade = 'C';
    color = '#D97706';
    bgColor = '#FFFBEB';
    borderColor = '#FDE68A';
    label = 'あと一歩';
  } else if (finalScore >= 39) {
    grade = 'D';
    color = '#EA580C';
    bgColor = '#FFF7ED';
    borderColor = '#FED7AA';
    label = '要対策';
  } else {
    grade = 'E';
    color = '#DC2626';
    bgColor = '#FEF2F2';
    borderColor = '#FECACA';
    label = '挑戦校';
  }

  gaps.sort((a, b) => b.priority - a.priority);
  const prefixTag = courseAdj.toeflRequired
    ? 'TOEFL iBT必須枠'
    : bm.englishPolicy === 'NEW_ORAL_SCREENING'
    ? '書類・口述選抜型'
    : bm.englishPolicy === 'NO_ENGLISH_EXAM'
    ? '要項：英語・TOEIC不要型'
    : bm.englishPolicy === 'WRITTEN_ENGLISH'
    ? '要項：英語筆記型'
    : courseAdj.toeicFullScoreCap
    ? `要項：TOEIC${courseAdj.toeicFullScoreCap}点上限`
    : `要項：TOEIC型(中央値${bm.medianToeic})`;

  const advice =
    activeWeight === 0
      ? '数値を入力するとコース別に判定します'
      : gaps.length > 0
      ? `${prefixTag} ・ ${gaps[0].text}`
      : `${prefixTag} ・ 基準達成`;

  return {
    grade,
    score: finalScore,
    color,
    bgColor,
    borderColor,
    label,
    advice,
    courseNote: courseAdj.courseBadgeText,
    benchmark: bm,
  };
}

export const AdmissionJudgePanel: React.FC<{
  targets: TargetUniversityItem[];
  articles?: any[];
}> = ({ targets }) => {
  const isDarkTheme = useAutoTimeTheme();
  const [profile, setProfile] = useState<UserAcademicProfile>({
    toeic: '',
    rank: '',
    classSize: '40',
    gpaAverage: '',
    studyHours: '',
  });
  const [savedFaculties, setSavedFaculties] = useState<Record<string, string>>({});
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [criteriaOpen, setCriteriaOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<{ target: TargetUniversityItem; result: JudgmentResult; rankIndex: number } | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          setProfile((prev) => ({ ...prev, ...parsed }));
        } else {
          setIsEditing(true);
        }
      })
      .catch(() => {});

    AsyncStorage.getItem(FACULTIES_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          setSavedFaculties(JSON.parse(raw));
        }
      })
      .catch(() => {});
  }, [targets]);

  const updateField = (key: keyof UserAcademicProfile, val: string) => {
    const cleaned = val.replace(/[^0-9.]/g, '');
    const next = { ...profile, [key]: cleaned };
    setProfile(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  };

  const hasAnyInput = Boolean(
    profile.toeic || profile.rank || profile.gpaAverage || profile.studyHours
  );

  const safeTargets = targets;

  const judgments = useMemo(() => {
    return safeTargets.map((t) => {
      const resolvedFaculty = t.faculty ?? savedFaculties[t.university] ?? '';
      return {
        target: { ...t, faculty: resolvedFaculty },
        result: evaluateJudgment(t.university, resolvedFaculty, profile),
      };
    });
  }, [safeTargets, savedFaculties, profile]);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.title}>合否判定</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pressable
            onPress={() => setCriteriaOpen((prev) => !prev)}
            style={{
              backgroundColor: isDarkTheme ? '#1E293B' : '#F1F5F9',
              borderWidth: 1,
              borderColor: isDarkTheme ? '#475569' : '#CBD5E1',
              borderRadius: 999,
              paddingHorizontal: 14,
              paddingVertical: 7,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: isDarkTheme ? '#E2E8F0' : '#0F172A' }}>
              判定基準 ›
            </Text>
          </Pressable>
          <Pressable
            style={styles.editToggleBtn}
            onPress={() => setIsEditing((v) => !v)}
          >
            <Text style={styles.editToggleText}>
              {isEditing ? '完了 ✓' : '編集 ✎'}
            </Text>
          </Pressable>
        </View>
      </View>

      {isEditing ? (
        <View style={styles.formGrid}>
          <View style={styles.inputBox}>
            <Text style={styles.fieldLabel}>TOEICスコア</Text>
            <View style={styles.inputUnitRow}>
              <TextInput
                style={styles.input}
                value={profile.toeic}
                onChangeText={(v) => updateField('toeic', v)}
                placeholder="750"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                maxLength={3}
              />
              <Text style={styles.unit}>点</Text>
            </View>
          </View>

          <View style={styles.inputBox}>
            <Text style={styles.fieldLabel}>個人平均点</Text>
            <View style={styles.inputUnitRow}>
              <TextInput
                style={styles.input}
                value={profile.gpaAverage}
                onChangeText={(v) => updateField('gpaAverage', v)}
                placeholder="85.0"
                placeholderTextColor="#94A3B8"
                keyboardType="decimal-pad"
                maxLength={5}
              />
              <Text style={styles.unit}>点</Text>
            </View>
          </View>

          <View style={styles.inputBox}>
            <Text style={styles.fieldLabel}>クラス席次</Text>
            <View style={styles.inputUnitRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={profile.rank}
                onChangeText={(v) => updateField('rank', v)}
                placeholder="5"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                maxLength={3}
              />
              <Text style={styles.unit}>位 /</Text>
              <TextInput
                style={[styles.input, { width: 42, textAlign: 'center' }]}
                value={profile.classSize}
                onChangeText={(v) => updateField('classSize', v)}
                placeholder="40"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                maxLength={3}
              />
              <Text style={styles.unit}>人</Text>
            </View>
          </View>

          <View style={styles.inputBox}>
            <Text style={styles.fieldLabel}>累計勉強時間</Text>
            <View style={styles.inputUnitRow}>
              <TextInput
                style={styles.input}
                value={profile.studyHours}
                onChangeText={(v) => updateField('studyHours', v)}
                placeholder="600"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                maxLength={5}
              />
              <Text style={styles.unit}>時間</Text>
            </View>
          </View>
        </View>
      ) : (
        <Pressable style={styles.statsStrip} onPress={() => setIsEditing(true)}>
          <View style={styles.statChip}>
            <Text style={styles.statChipLabel}>TOEIC</Text>
            <Text style={styles.statChipVal}>
              {profile.toeic ? `${profile.toeic}点` : '未入力'}
            </Text>
          </View>
          <View style={styles.statChip}>
            <Text style={styles.statChipLabel}>席次</Text>
            <Text style={styles.statChipVal}>
              {profile.rank ? `${profile.rank}/${profile.classSize || 40}位` : '未入力'}
            </Text>
          </View>
          <View style={styles.statChip}>
            <Text style={styles.statChipLabel}>個人平均</Text>
            <Text style={styles.statChipVal}>
              {profile.gpaAverage ? `${profile.gpaAverage}点` : '未入力'}
            </Text>
          </View>
          <View style={styles.statChip}>
            <Text style={styles.statChipLabel}>勉強時間</Text>
            <Text style={styles.statChipVal}>
              {profile.studyHours ? `${profile.studyHours}h` : '未入力'}







            </Text>
          </View>
        </Pressable>
      )}






















































      {safeTargets.length === 0 ? (
        <Text style={styles.emptyGuide}>
          上の「志望校」から大学・コースを追加するとS〜E判定が表示されます
        </Text>
      ) : (
        <View style={styles.judgeList}>
          {judgments.map(({ target, result }, idx) => {
            const resultColors = getJudgmentColors(result, isDarkTheme);
            return (
            <Pressable
              key={target.university + '_' + (target.faculty || '') + '_' + idx}
              style={({ pressed }) => [
                styles.judgeRow,
                hasAnyInput && {
                  borderColor: resultColors.borderColor,
                  borderWidth: 1.5,
                },
                pressed && { opacity: 0.78, backgroundColor: isDarkTheme ? '#334155' : '#F8FAFC' },
              ]}
              onPress={() => setSelectedDetail({ target, result, rankIndex: idx + 1 })}
            >
              <View
                style={[
                  styles.gradeBox,
                  {
                    backgroundColor: resultColors.bgColor,
                    borderColor: resultColors.borderColor,
                  },
                ]}
              >
                <Text style={[styles.gradeLetter, { color: resultColors.color }]}>
                  {hasAnyInput ? result.grade : '-'}
                </Text>
                <Text style={[styles.gradeSub, { color: resultColors.color }]}>
                  {hasAnyInput ? '判定' : '未判定'}
                </Text>
              </View>

              <View style={styles.judgeBody}>
                <View style={styles.judgeTitleRow}>
                  <Text style={styles.judgeUni} numberOfLines={1}>
                    第{idx + 1}希望 {target.university}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    {hasAnyInput && (
                      <Text style={[styles.statusTag, { color: resultColors.color }]}>
                        {result.label} ({result.score}pt)
                      </Text>
                    )}
                    <View style={styles.youkouBadge}>
                      <Text style={styles.youkouBadgeText}>要項 ›</Text>
                    </View>
                  </View>
                </View>

                {target.faculty ? (
                  <Text style={styles.judgeCourse} numberOfLines={1}>
                    {target.faculty}
                  </Text>
                ) : null}

                

                
              </View>
            </Pressable>
            );
          })}
        </View>
      )}
      <JudgeCriteriaModal
        visible={criteriaOpen}
        onClose={() => setCriteriaOpen(false)}
      />

      {/* 大学・学科タップ時の募集要項詳細モーダル */}
      <Modal
        visible={selectedDetail !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedDetail(null)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setSelectedDetail(null)}
        >
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            {selectedDetail && (() => {
              const { target, result, rankIndex } = selectedDetail;
              const resultColors = getJudgmentColors(result, isDarkTheme);
              const sched = Array.isArray(UNIVERSITY_SCHEDULES_SAFE)
                ? UNIVERSITY_SCHEDULES_SAFE.find((s: any) =>
                    target.university.includes(s.keyword) || (s.keyword && s.keyword.includes(target.university))
                  )
                : null;

              return (
                <>
                  <View style={styles.modalHeader}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.modalSubTag}>第{rankIndex}希望 募集要項・判定詳細</Text>
                      <Text style={styles.modalTitle}>{target.university}</Text>
                      {target.faculty ? (
                        <Text style={styles.modalFaculty}>{target.faculty}</Text>
                      ) : null}
                    </View>
                    <Pressable
                      onPress={() => setSelectedDetail(null)}
                      style={styles.modalCloseBtn}
                    >
                      <Text style={styles.modalCloseText}>✕</Text>
                    </Pressable>
                  </View>

                  <ScrollView style={{ maxHeight: 430 }} showsVerticalScrollIndicator={false}>
                    <View
                      style={[
                        styles.modalJudgeBanner,
                        {
                          backgroundColor: resultColors.bgColor,
                          borderColor: resultColors.borderColor,
                        },
                      ]}
                    >
                      <Text style={[styles.modalGradeBig, { color: resultColors.color }]}>
                        {hasAnyInput ? result.grade + '判定' : '未判定'}
                      </Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.modalJudgeLabel, { color: resultColors.color }]}>
                          {hasAnyInput ? result.label + '（総合スコア ' + result.score + 'pt）' : '数値を入力すると判定されます'}
                        </Text>
                        
                      </View>
                    </View>

                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>📋 試験科目・募集人員・学科別要項</Text>
                      <Text style={styles.modalSectionBody}>
                        {result.courseNote || result.benchmark.policyNote}
                      </Text>
                    </View>

                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>🌐 英語試験・外部スコア要件</Text>
                      <Text style={styles.modalSectionBody}>
                        {result.benchmark.policyNote}
                      </Text>
                      {result.benchmark.weights.toeic > 0 && (
                        <Text style={styles.modalSectionSub}>
                          • 合格目安TOEIC：{result.benchmark.baseToeic}点（体験記中央値：{result.benchmark.medianToeic}点）
                        </Text>
                      )}
                    </View>

                    {sched && (
                      <View style={styles.modalSection}>
                        <Text style={styles.modalSectionTitle}>🗓️ 出願時期・推薦枠・提出書類</Text>
                        <Text style={styles.modalSectionSub}>• 出願時期目安：{sched.applicationPeriod}</Text>
                        <Text style={styles.modalSectionSub}>• 推薦入試：{sched.recommendationStandard}</Text>
                        <Text style={styles.modalSectionSub}>• 英語方針：{sched.englishPolicy}</Text>
                        {Array.isArray(sched.requiredDocs) && (
                          <Text style={styles.modalSectionSub}>
                            • 主な必要書類：{sched.requiredDocs.join('、')}
                          </Text>
                        )}
                      </View>
                    )}

                    <Text style={styles.modalDisclaimer}>
                      ※ 試験科目・募集人員・出願期間は年度や学科改組により変更される場合があります。最終確認は必ず各大学の最新公式募集要項をご確認ください。
                    </Text>
                  </ScrollView>
                </>
              );
            })()}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = createAutoDarkStyleSheet(StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  editToggleBtn: {
    backgroundColor: '#134E4A',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#0D9488',
  },
  editToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  formGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  inputBox: {
    width: '48.5%',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 9,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 4,
  },
  inputUnitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  unit: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  statsStrip: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  statChip: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  statChipLabel: {
    fontSize: 10,
    color: '#475569',
    fontWeight: '600',
  },
  statChipVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  emptyGuide: {
    fontSize: 12,
    color: '#475569',
  },
  judgeList: {
    gap: 8,
  },
  judgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 9,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    gap: 10,
  },
  gradeBox: {
    width: 46,
    height: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeLetter: {
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 21,
  },
  gradeSub: {
    fontSize: 9,
    fontWeight: '700',
  },
  judgeBody: {
    flex: 1,
  },
  judgeTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  judgeUni: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  judgeCourse: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1D4ED8',
    marginTop: 1,
  },
  statusTag: {
    fontSize: 11,
    fontWeight: '700',
  },
  judgeDetail: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  judgeCourseNote: {
    fontSize: 10,
    color: '#475569',
    marginTop: 1.5,
  },
  youkouBadge: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  youkouBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 10,
  },
  modalSubTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
    marginBottom: 2,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalFaculty: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1D4ED8',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  modalJudgeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  modalGradeBig: {
    fontSize: 20,
    fontWeight: '800',
  },
  modalJudgeLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalJudgeAdvice: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  modalSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  modalSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 5,
  },
  modalSectionBody: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#0F172A',
    fontWeight: '500',
  },
  modalSectionSub: {
    fontSize: 11.5,
    lineHeight: 17,
    color: '#475569',
    marginTop: 4,
  },
  modalDisclaimer: {
    fontSize: 10.5,
    lineHeight: 15,
    color: '#94A3B8',
    marginTop: 4,
    marginBottom: 4,
  },
}));

export default AdmissionJudgePanel;






