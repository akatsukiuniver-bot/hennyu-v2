import zenpenArticles from './zenpenArticles.json';
import noteArticles from './noteArticles.json';
import onlineHennyuArticles from './onlineHennyuArticles.json';
import referenceBooks from './referenceBooks.json';
import { deduplicateExperiences } from './experienceUtils';
import otherArticles from './otherArticles.json';


export interface UniversityScheduleInfo {
  keyword: string;
  displayName: string;
  applicationPeriod: string;
  examDate: string; // YYYY-MM-DD (次回標準日程)
  resultDate: string;
  englishPolicy: string;
  recommendationStandard: string;
  requiredDocs: string[];
  toeicValidityMonths: number;
}

export const UNIVERSITY_MASTER: UniversityScheduleInfo[] = [
  {
    keyword: '大阪大学',
    displayName: '大阪大学（工学部・基礎工学部）',
    applicationPeriod: '5月下旬〜6月上旬',
    examDate: '2027-07-04',
    resultDate: '7月中旬',
    englishPolicy: 'TOEIC L&R 公開テスト（IP不可）または TOEFL iBT スコア提出必須',
    recommendationStandard: '推薦枠なし（一般選抜のみ）',
    requiredDocs: ['入学志願票', 'TOEIC公式認定証(またはTOEFL)', '成績証明書', '卒業見込証明書'],
    toeicValidityMonths: 24,
  },
  {
    keyword: '神戸大学',
    displayName: '神戸大学（工学部・理学部）',
    applicationPeriod: '6月中旬',
    examDate: '2027-08-24',
    resultDate: '9月上旬',
    englishPolicy: 'TOEIC L&R 公開テストスコア提出必須',
    recommendationStandard: '推薦枠なし（一般選抜のみ）',
    requiredDocs: ['志願票', 'TOEIC公式認定証', '成績証明書', '調査書'],
    toeicValidityMonths: 24,
  },
  {
    keyword: '筑波大学',
    displayName: '筑波大学（理工学群・情報学群）',
    applicationPeriod: '5月下旬〜6月上旬',
    examDate: '2027-07-03',
    resultDate: '7月中旬',
    englishPolicy: 'TOEIC L&R 公開テストスコア提出必須',
    recommendationStandard: '推薦枠なし（一般選抜のみ・TOEIC＋当日筆記）',
    requiredDocs: ['志願票', 'TOEIC公式認定証', '成績証明書'],
    toeicValidityMonths: 24,
  },
  {
    keyword: '東北大学',
    displayName: '東北大学（工学部）',
    applicationPeriod: '7月上旬',
    examDate: '2027-08-19',
    resultDate: '8月下旬',
    englishPolicy: 'TOEIC L&R または TOEFL iBT スコア提出必須',
    recommendationStandard: '推薦枠なし（一般選抜のみ）',
    requiredDocs: ['入学願書', '成績証明書', '卒業見込証明書'],
    toeicValidityMonths: 24,
  },
  {
    keyword: '名古屋大学',
    displayName: '名古屋大学（工学部）',
    applicationPeriod: '7月上旬',
    examDate: '2027-08-20',
    resultDate: '9月上旬',
    englishPolicy: 'TOEIC L&R または TOEFL iBT スコア提出',
    recommendationStandard: '推薦枠なし（一般選抜のみ）',
    requiredDocs: ['入学願書', 'TOEIC公式認定証', '成績証明書'],
    toeicValidityMonths: 24,
  },
  {
    keyword: '九州大学',
    displayName: '九州大学（工学部）',
    applicationPeriod: '7月上旬',
    examDate: '2027-08-21',
    resultDate: '9月上旬',
    englishPolicy: 'TOEIC L&R または TOEFL スコア提出必須',
    recommendationStandard: '推薦枠なし（一般選抜のみ）',
    requiredDocs: ['入学志願票', 'TOEIC公式認定証（またはTOEFL）', '成績証明書'],
    toeicValidityMonths: 24,
  },
  {
    keyword: '東京農工大学',
    displayName: '東京農工大学（工学部）',
    applicationPeriod: '5月下旬',
    examDate: '2027-06-26',
    resultDate: '7月上旬',
    englishPolicy: '工学部学力は独自英語筆記（TOEIC不要）／推薦・農学部はTOEIC提出',
    recommendationStandard: '推薦選抜あり（席次上位10〜15%以内が目安）',
    requiredDocs: ['志願票', 'TOEIC公式認定証', '推薦書', '志望理由書'],
    toeicValidityMonths: 24,
  },
  {
    keyword: '電気通信大学',
    displayName: '電気通信大学（情報理工学域）',
    applicationPeriod: '4月下旬（推薦）/ 5月下旬（学力）',
    examDate: '2027-06-27',
    resultDate: '7月上旬',
    englishPolicy: '推薦：TOEIC提出不要（口頭試問）／学力：TOEIC L&R提出必須',
    recommendationStandard: '推薦選抜あり（席次上位15%以内が目安）',
    requiredDocs: ['志願票', 'TOEIC公式認定証（学力のみ）', '成績証明書', '推薦書（推薦のみ）'],
    toeicValidityMonths: 24,
  },
  {
    keyword: '長岡技術科学大学',
    displayName: '長岡技術科学大学（工学部）',
    applicationPeriod: '4月中旬（推薦・5月試験）/ 5月中旬（学力・6月試験）',
    examDate: '2027-06-12',
    resultDate: '6月下旬',
    englishPolicy: '推薦：面接・口頭試問中心／学力：英語・数学・専門筆記あり',
    recommendationStandard: '推薦選抜あり（席次上位30%以内・学校長推薦）',
    requiredDocs: ['入学志願票', '推薦書', '成績証明書', '志望理由書'],
    toeicValidityMonths: 24,
  },
  {
    keyword: '豊橋技術科学大学',
    displayName: '豊橋技術科学大学（工学部）',
    applicationPeriod: '4月中旬（推薦・5月試験）/ 5月中旬（学力・6月試験）',
    examDate: '2027-06-13',
    resultDate: '6月下旬',
    englishPolicy: '推薦：面接・口頭試問中心／学力：英語・数学・専門筆記あり',
    recommendationStandard: '推薦選抜あり（席次上位30%以内・学校長推薦）',
    requiredDocs: ['入学志願票', '推薦書', '成績証明書', '志望理由書'],
    toeicValidityMonths: 24,
  },
];

export function findUniversityInfo(univName: string): UniversityScheduleInfo {
  const clean = univName.trim();
  const found = UNIVERSITY_MASTER.find(
    (u) => clean.includes(u.keyword) || u.keyword.includes(clean)
  );
  if (found) return found;
  return {
    keyword: clean,
    displayName: clean || '志望大学',
    applicationPeriod: '5月〜7月頃（要項確認）',
    examDate: '2027-07-15',
    resultDate: '7月下旬〜8月',
    englishPolicy: 'TOEICスコア提出 または 当日英語筆記',
    recommendationStandard: '推薦枠の有無・基準は募集要項PDFで確認',
    requiredDocs: ['入学志願票', '成績証明書', '卒業見込証明書', 'TOEIC認定証'],
    toeicValidityMonths: 24,
  };
}

export function getDaysUntil(dateStr: string): number {
  const [ty, tm, td] = dateStr.split('-').map(Number);
  const target = new Date(ty, (tm || 1) - 1, td || 1);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function detectScheduleConflicts(universities: string[]): string[] {
  const valid = universities.map((u) => u.trim()).filter(Boolean);
  const infos = valid.map(findUniversityInfo);
  const warnings: string[] = [];

  for (let i = 0; i < infos.length; i++) {
    for (let j = i + 1; j < infos.length; j++) {
      if (infos[i].displayName === infos[j].displayName) continue;
      const d1 = new Date(infos[i].examDate + 'T00:00:00').getTime();
      const d2 = new Date(infos[j].examDate + 'T00:00:00').getTime();
      const gapDays = Math.abs(Math.round((d1 - d2) / (1000 * 60 * 60 * 24)));
      if (gapDays === 0) {
        warnings.push(
          `⚠️ 日程重複:「${infos[i].keyword}」と「${infos[j].keyword}」は試験日（${infos[i].examDate}）が同日のため併願不可の可能性があります`
        );
      } else if (gapDays === 1) {
        warnings.push(
          `⚡ 連日試験注意:「${infos[i].keyword}」（${infos[i].examDate}）と「${infos[j].keyword}」（${infos[j].examDate}）は1日違いです（移動・宿泊計画必須）`
        );
      }
    }
  }
  return warnings;
}

export interface BookRankingItem {
  id: string;
  title: string;
  subject: string;
  level: string;
  mentionCount: number;
}

const rawAllExperienceArticles: any[] = [
  ...(Array.isArray(zenpenArticles) ? zenpenArticles.map(a => ({ ...a, source: a.source || 'ZENPEN' })) : []),
  ...(Array.isArray(noteArticles) ? noteArticles.map(a => ({ ...a, source: a.source || 'note' })) : []),
  ...(Array.isArray(onlineHennyuArticles) ? onlineHennyuArticles.map(a => ({ ...a, source: a.source || 'オンライン編入学院' })) : []),
  ...(Array.isArray(otherArticles) ? otherArticles.map(a => ({ ...a, source: a.source || 'その他' })) : []),
];
export const ALL_DEDUPLICATED_EXPERIENCES: any[] = deduplicateExperiences(rawAllExperienceArticles);

export function computeBookRankings(targetUniversity?: string): BookRankingItem[] {
  const allArticles: any[] = ALL_DEDUPLICATED_EXPERIENCES;

  const filteredArticles = targetUniversity && targetUniversity.trim()
    ? allArticles.filter(
        (a) =>
          (a.university && a.university.includes(targetUniversity.trim())) ||
          (a.title && a.title.includes(targetUniversity.trim()))
      )
    : allArticles;

  const pool = filteredArticles.length > 0 ? filteredArticles : allArticles;
  const books: any[] = referenceBooks as any[];

  return books
    .map((book, idx) => {
      const title: string = book.title || '';
      // 書籍名の主要キーワード（最初の8文字や略称）で体験記内を照合
      const shortKey = title
        .replace(/【.*?】|\(.*?\)|（.*?）|改訂版|新版|第\d+版/g, '')
        .trim()
        .slice(0, 10);

      let count = 0;
      if (shortKey.length >= 3) {
        for (const art of pool) {
          const blob = `${art.title || ''} ${art.content || ''}`;
          if (blob.includes(shortKey)) count++;
        }
      }
      // 体験記内での実言及数にベース人気度を加味
      const baseMentions = typeof book.mentions === 'number' ? book.mentions : 0;
      return {
        id: String(book.id || idx),
        title,
        subject: book.subject || '数学・専門',
        level: book.level || '標準',
        mentionCount: count > 0 ? count : baseMentions,
      };
    })
    .sort((a, b) => b.mentionCount - a.mentionCount);
}

export function getUniversityToeicStats(univName: string) {
  const allArticles: any[] = ALL_DEDUPLICATED_EXPERIENCES;
  const clean = univName.trim();
  const scores = allArticles
    .filter(
      (a) =>
        a.isRecent3Years &&
        a.isPassed &&
        typeof a.toeicScore === 'number' &&
        ((a.university && a.university.includes(clean)) ||
          (a.title && a.title.includes(clean)))
    )
    .map((a) => a.toeicScore as number);

  if (scores.length === 0) return null;
  const avg = Math.round(scores.reduce((s, v) => s + v, 0) / scores.length);
  const min = Math.min(...scores);
  const max = Math.max(...scores);
  return { count: scores.length, avg, min, max };
}

export function checkToeicExpiry(testDateStr: string, examDateStr: string): {
  isValid: boolean;
  message: string;
} {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(testDateStr)) {
    return {
      isValid: true,
      message: '受験日（YYYY-MM-DD）を入力すると2年有効期限を自動判定します',
    };
  }
  const testDate = new Date(testDateStr + 'T00:00:00');
  const examDate = new Date(examDateStr + 'T00:00:00');
  const twoYearsLater = new Date(testDate);
  twoYearsLater.setFullYear(twoYearsLater.getFullYear() + 2);

  if (twoYearsLater.getTime() < examDate.getTime()) {
    return {
      isValid: false,
      message: `⚠️ 期限切れ注意: 受験日から2年経過するため、試験日（${examDateStr}）までに再受験が必要です`,
    };
  }
  return {
    isValid: true,
    message: `✅ 有効期限内: 試験日（${examDateStr}）までスコア提出に利用可能です`,
  };
}

