import { createAutoDarkStyleSheet } from '../hooks/createAutoDarkStyleSheet';
import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import zenpenArticles from '../data/zenpenArticles.json';
import noteArticles from '../data/noteArticles.json';
import onlineHennyuArticles from '../data/onlineHennyuArticles.json';
import otherArticles from '../data/otherArticles.json';

import { deduplicateExperiences } from '../data/experienceUtils';

export interface TargetUniBookItem {
  university: string;
  faculty?: string;
}

export interface LibraryBookEntry {
  id?: string;
  title: string;
  subject?: string;
  category?: string;
  level?: string;
  url?: string;
  amazonUrl?: string;
  keywords?: string[];
}

interface ArticleRecord {
  title?: string;
  university?: string;
  isPassed?: boolean;
  books?: string[];
  usedBooks?: string[];
  summary?: string;
  content?: string;
  tags?: string[];
  source?: string;
}

const rawRankingArticles: any[] = [
  ...(Array.isArray(zenpenArticles) ? zenpenArticles.map(a => ({ ...a, source: a.source || 'ZENPEN' })) : []),
  ...(Array.isArray(noteArticles) ? noteArticles.map(a => ({ ...a, source: a.source || 'note' })) : []),
  ...(Array.isArray(onlineHennyuArticles) ? onlineHennyuArticles.map(a => ({ ...a, source: a.source || 'オンライン編入学院' })) : []),
  ...(Array.isArray(otherArticles) ? otherArticles.map(a => ({ ...a, source: a.source || 'その他' })) : []),
];

const ALL_PASSED_ARTICLES: ArticleRecord[] = deduplicateExperiences(rawRankingArticles).filter((a) => a && a.isPassed !== false);


// 汎用すぎる単語を除外し、書籍固有の識別キーワードのみで高精度にマッチングする辞書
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
  { titleMatch: /弱点克服.*大学生の微積分/, exactPatterns: [/弱点克服.*微積分/] },
  { titleMatch: /弱点克服.*大学生の線形代数/, exactPatterns: [/弱点克服.*線形代数/] },
  { titleMatch: /弱点克服.*大学生の初等力学/, exactPatterns: [/弱点克服.*初等力学/, /弱点克服.*力学/] },
  { titleMatch: /弱点克服.*大学生の電磁気学/, exactPatterns: [/弱点克服.*電磁気/] },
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
  { titleMatch: /演習.*材料力学|材料力学/, exactPatterns: [/材料力学/] },
  { titleMatch: /演習.*機械力学|機械力学/, exactPatterns: [/機械力学/] },
  { titleMatch: /演習.*流体力学|流体力学/, exactPatterns: [/流体力学/] },
  { titleMatch: /電気回路/, exactPatterns: [/電気回路/] },
  { titleMatch: /電子回路/, exactPatterns: [/電子回路/] },
];

function buildExactMatchers(book: LibraryBookEntry): RegExp[] {
  const title = (book.title || '').trim();
  for (const rule of SPECIFIC_BOOK_RULES) {
    if (rule.titleMatch.test(title)) {
      return rule.exactPatterns;
    }
  }
  // サブタイトル（：や（以降）を除いた固有書名（6文字以上）で厳密一致
  const coreTitle = title
    .replace(/【.*?】|[.*?]|(.*?)|（.*?）/g, '')
    .split(/[:：]/)[0]
    .trim();
  if (coreTitle.length >= 5) {
    const escaped = coreTitle.replace(/[.*+?^${}()|[]\\]/g, '\\$&');
    return [new RegExp(escaped)];
  }
  return [];
}

export const TargetBooksRankingCard: React.FC<{
  targets: TargetUniBookItem[];
  books: LibraryBookEntry[];
  selectedSubject?: string;
  onSelectBook?: (book: LibraryBookEntry) => void;
}> = ({ targets, books, selectedSubject, onSelectBook }) => {
  const safeTargets = targets;
  const targetUnis = useMemo(
    () => Array.from(new Set(safeTargets.map((t) => t.university).filter(Boolean))),
    [safeTargets]
  );

  const safeBooks = useMemo(
    () => (Array.isArray(books) ? books.filter((b) => b && b.title) : []),
    [books]
  );

  // 科目カテゴリー一覧を自動抽出
  const categories = useMemo(() => {
    const set = new Set<string>();
    safeBooks.forEach((b) => {
      const cat = b.subject || b.category;
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [safeBooks]);

  const [selectedUni, setSelectedUni] = useState<string>('ALL');
  const [localCategory, setLocalCategory] = useState<string>('ALL');

  const activeCategory =
    selectedSubject && selectedSubject !== 'すべて' && selectedSubject !== 'ALL'
      ? selectedSubject
      : localCategory;

  const activeUni =
    selectedUni !== 'ALL' && targetUnis.includes(selectedUni)
      ? selectedUni
      : 'ALL';

  const { rankedBooks, scopeLabel } = useMemo(() => {
    const filteredArticles =
      activeUni !== 'ALL'
        ? ALL_PASSED_ARTICLES.filter((a) => a.university === activeUni)
        : targetUnis.length > 0
        ? ALL_PASSED_ARTICLES.filter((a) => a.university && targetUnis.includes(a.university))
        : ALL_PASSED_ARTICLES;

    const targetPool = filteredArticles.length > 0 ? filteredArticles : ALL_PASSED_ARTICLES;

    const articleTexts = targetPool.map((a) => {
      const joinedBooks = [
        ...(Array.isArray(a.books) ? a.books : []),
        ...(Array.isArray(a.usedBooks) ? a.usedBooks : []),
        ...(Array.isArray(a.tags) ? a.tags : []),
      ].join(' ');
      return `${a.title || ''} ${joinedBooks} ${a.summary || ''} ${a.content || ''}`;
    });

    const categoryFilteredBooks =
      activeCategory === 'ALL'
        ? safeBooks
        : safeBooks.filter((b) => (b.subject || b.category) === activeCategory);

    const scored = categoryFilteredBooks
      .map((book, originalIdx) => {
        const matchers = buildExactMatchers(book);
        let hitCount = 0;
        if (matchers.length > 0) {
          for (const text of articleTexts) {
            if (matchers.some((rx) => rx.test(text))) {
              hitCount += 1;
            }
          }
        }
        return { book, hitCount, originalIdx };
      })
      .filter((item) => item.hitCount > 0)
      .sort((a, b) => b.hitCount - a.hitCount || a.originalIdx - b.originalIdx)
      .slice(0, 5);

    const label =
      activeUni !== 'ALL'
        ? `${activeUni} 合格者の人気順`
        : targetUnis.length > 0
        ? `志望校（${targetUnis.join('・')}）合格者の人気順`
        : '全合格体験記の人気順';

    return {
      rankedBooks: scored,
      scopeLabel: label,
    };
  }, [activeUni, activeCategory, targetUnis, safeBooks]);

  if (safeBooks.length === 0) return null;

  const handlePressBook = (book: LibraryBookEntry) => {
    if (onSelectBook) {
      onSelectBook(book);
      return;
    }
    const targetUrl = book.url || book.amazonUrl;
    if (targetUrl) {
      Linking.openURL(targetUrl).catch(() => {});
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>志望校の合格者が使った参考書</Text>
          <Text style={styles.subtitle}>{scopeLabel}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>科目別TOP5</Text>
        </View>
      </View>

      {/* 志望校切り替えチップ */}
      {targetUnis.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <Pressable
            style={[styles.chip, activeUni === 'ALL' && styles.chipActive]}
            onPress={() => setSelectedUni('ALL')}
          >
            <Text style={[styles.chipText, activeUni === 'ALL' && styles.chipTextActive]}>
              志望校すべて
            </Text>
          </Pressable>
          {targetUnis.map((uni) => (
            <Pressable
              key={uni}
              style={[styles.chip, activeUni === uni && styles.chipActive]}
              onPress={() => setSelectedUni(uni)}
            >
              <Text style={[styles.chipText, activeUni === uni && styles.chipTextActive]}>
                {uni}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* 科目カテゴリー切り替えチップ */}
      {categories.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          <Pressable
            style={[styles.catChip, activeCategory === 'ALL' && styles.catChipActive]}
            onPress={() => setLocalCategory('ALL')}
          >
            <Text style={[styles.catText, activeCategory === 'ALL' && styles.catTextActive]}>
              全科目
            </Text>
          </Pressable>
          {categories.map((cat) => (
            <Pressable
              key={cat}
              style={[styles.catChip, activeCategory === cat && styles.catChipActive]}
              onPress={() => setLocalCategory(cat)}
            >
              <Text style={[styles.catText, activeCategory === cat && styles.catTextActive]}>
                {cat}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {rankedBooks.length === 0 ? (
        <Text style={styles.emptyText}>
          該当する科目・志望校での参考書データがありません
        </Text>
      ) : (
        <View style={styles.list}>
          {rankedBooks.map(({ book }, idx) => {
            const subject = book.subject || book.category || '参考書';
            const level = book.level || '';
            return (
              <Pressable
                key={`${book.title}_${idx}`}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
                onPress={() => handlePressBook(book)}
              >
                <View
                  style={[
                    styles.rankBadge,
                    idx === 0 && styles.rank1,
                    idx === 1 && styles.rank2,
                    idx === 2 && styles.rank3,
                  ]}
                >
                  <Text style={[styles.rankText, idx <= 2 && { color: '#FFFFFF' }]}>
                    {idx + 1}
                  </Text>
                </View>

                <View style={styles.bookBody}>
                  <Text style={styles.bookTitle} numberOfLines={1}>
                    {book.title}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text style={styles.subjectTag}>{subject}</Text>
                    {level ? <Text style={styles.levelText}>{level}</Text> : null}
                  </View>
                </View>

                <Text style={styles.arrow}>›</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = createAutoDarkStyleSheet(StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  subtitle: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  badge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  catRow: {
    flexDirection: 'row',
    gap: 5,
    paddingBottom: 10,
  },
  catChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  catChipActive: {
    backgroundColor: '#CCFBF1',
    borderColor: '#5EEAD4',
  },
  catText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#475569',
  },
  catTextActive: {
    color: '#0F766E',
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 12,
    color: '#475569',
    paddingVertical: 6,
  },
  list: {
    gap: 7,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rank1: { backgroundColor: '#D97706' },
  rank2: { backgroundColor: '#64748B' },
  rank3: { backgroundColor: '#B45309' },
  rankText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E293B',
  },
  bookBody: {
    flex: 1,
  },
  bookTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  subjectTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0F766E',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  levelText: {
    fontSize: 10.5,
    color: '#475569',
    fontWeight: '600',
  },
  arrow: {
    fontSize: 18,
    color: '#94A3B8',
    fontWeight: '600',
  },
}));

export default TargetBooksRankingCard;
