import { createAutoDarkStyleSheet } from '../hooks/createAutoDarkStyleSheet';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

const SUBJECT_PALETTE: Record<string, { bg: string; accent: string; badge: string }> = {
  数学: { bg: '#EFF6FF', accent: '#1D4ED8', badge: 'MATH' },
  物理: { bg: '#F0FDF4', accent: '#047857', badge: 'PHYSICS' },
  '英語・TOEIC': { bg: '#FFFBEB', accent: '#b55409', badge: 'ENGLISH' },
  英語: { bg: '#FFFBEB', accent: '#B45309', badge: 'ENGLISH' },
  TOEIC: { bg: '#FFFBEB', accent: '#B45309', badge: 'TOEIC' },
  化学: { bg: '#FDF2F8', accent: '#BE185D', badge: 'CHEM' },
  '機械・電気': { bg: '#F5F3FF', accent: '#6D28D9', badge: 'ENG' },
  情報: { bg: '#ECFEFF', accent: '#0E7490', badge: 'CS' },
};

const MASEMA_SPINE_COLORS: { pattern: RegExp; color: string }[] = [
  { pattern: /演習.*力学/, color: '#0284C7' },
  { pattern: /微分積分/, color: '#BE123C' },
  { pattern: /線形代数/, color: '#0369A1' },
  { pattern: /複素関数/, color: '#4338CA' },
  { pattern: /ベクトル解析/, color: '#6D28D9' },
  { pattern: /フーリエ解析/, color: '#B45309' },
  { pattern: /確率統計/, color: '#0F766E' },
  { pattern: /常微分方程式/, color: '#047857' },
  { pattern: /力学/, color: '#B91C1C' },
  { pattern: /電磁気学/, color: '#15803D' },
  { pattern: /熱力学/, color: '#991B1B' },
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

// 主要参考書のISBN13マッピング（確実に書影を引くため）
const KNOWN_ISBN_MAP: { pattern: RegExp; isbn: string }[] = [
  { pattern: /編入数学徹底研究/, isbn: '9784805208168' },
  { pattern: /編入数学過去問特訓/, isbn: '9784805208410' },
  { pattern: /大学編入のための数学問題集/, isbn: '9784477026275' },
  { pattern: /細野.*微分積分/, isbn: '9784098374014' },
  { pattern: /細野.*ベクトル/, isbn: '9784098374069' },
  { pattern: /細野.*確率/, isbn: '9784098374021' },
  { pattern: /線形代数キャンパス/, isbn: '9784866151533' },
  { pattern: /微分積分キャンパス/, isbn: '9784866151526' },
  { pattern: /常微分方程式キャンパス/, isbn: '9784866151564' },
  { pattern: /ベクトル解析キャンパス/, isbn: '9784866151588' },
  { pattern: /複素関数キャンパス/, isbn: '9784866151571' },
  { pattern: /フーリエ解析キャンパス/, isbn: '9784866151595' },
  { pattern: /確率統計キャンパス/, isbn: '9784866151601' },
  { pattern: /力学キャンパス/, isbn: '9784866151618' },
  { pattern: /電磁気学キャンパス/, isbn: '9784866151625' },
  { pattern: /熱力学キャンパス/, isbn: '9784866151632' },
  { pattern: /弱点克服.*大学生の微積分/, isbn: '9784489021169' },
  { pattern: /弱点克服.*大学生の線形代数/, isbn: '9784489021176' },
  { pattern: /弱点克服.*大学生の初等力学/, isbn: '9784489021534' },
  { pattern: /弱点克服.*大学生の電磁気学/, isbn: '9784489021794' },
  { pattern: /基礎物理学演習/, isbn: '9784781904412' },
  { pattern: /演習力学/, isbn: '9784781905037' },
  { pattern: /電磁気学演習/, isbn: '9784000077835' },
  { pattern: /金のフレーズ/, isbn: '9784023315686' },
  { pattern: /出る1000|でる1000/, isbn: '9784757430259' },
  { pattern: /公式.*問題集.*10/, isbn: '9784906033737' },
  { pattern: /DUOs*3.0|Duo/, isbn: '9784900790056' },
  { pattern: /速読英単語.*必修/, isbn: '9784865314380' },
  { pattern: /システム英単語/, isbn: '9784796111386' },
];

const imageUrlCache: Record<string, string | null> = {};

function extractIsbn(book: any): string | null {
  if (book?.isbn) return String(book.isbn).replace(/[^0-9X]/gi, '');
  const url = String(book?.url || book?.amazonUrl || '');
  const dpMatch = url.split('/dp/')[1] || url.split('/gp/product/')[1] || '';
  const asin = dpMatch.slice(0, 10).toUpperCase();
  if (/^[0-9]{9}[0-9X]$/.test(asin)) {
    const core = '978' + asin.slice(0, 9);
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += Number(core[i]) * (i % 2 === 0 ? 1 : 3);
    }
    const check = (10 - (sum % 10)) % 10;
    return core + String(check);
  }
  const title = String(book?.title || '');
  for (const item of KNOWN_ISBN_MAP) {
    if (item.pattern.test(title)) return item.isbn;
  }
  return null;
}

export const BookCoverThumb: React.FC<{ book: any }> = ({ book }) => {
  const title = String(book?.title || '');
  const subject = String(book?.subject || book?.category || '数学');
  const isMasemaSeries =
    /マセマ|キャンパス.?ゼミ|(?:線形代数|微分積分|複素関数|ベクトル解析)キャンパス/.test(title);
  const masemaColor = isMasemaSeries
    ? String(
        book?.spineColor ||
          book?.coverColor ||
          MASEMA_SPINE_COLORS.find((item) => item.pattern.test(title))?.color ||
          '#0369A1'
      )
    : '';
  const palette = isMasemaSeries
    ? { bg: masemaColor, accent: getContrastingTextColor(masemaColor), badge: 'マセマ' }
    : SUBJECT_PALETTE[subject] || {
    bg: '#F1F5F9',
    accent: '#0F766E',
    badge: 'BOOK',
  };

  const directImg = book?.imageUrl || book?.coverUrl || book?.thumbnail || null;
  const isbn = extractIsbn(book);
  const initialUri =
    directImg ||
    (isbn ? `https://ndlsearch.ndl.go.jp/thumbnail/${isbn}.jpg` : null) ||
    imageUrlCache[title] ||
    null;

  const coverKey = `${title}|${initialUri || ''}`;
  const [coverState, setCoverState] = useState<{
    key: string;
    uri: string | null;
    failed: boolean;
  }>(() => ({ key: coverKey, uri: initialUri, failed: false }));
  const currentCoverState =
    coverState.key === coverKey
      ? coverState
      : { key: coverKey, uri: initialUri, failed: false };

  useEffect(() => {
    if (initialUri || imageUrlCache[title] !== undefined) return;
    const cleanQuery = title.replace(/[:：].*$/, '').trim();
    if (!cleanQuery) return;

    let cancelled = false;
    fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(cleanQuery)}&maxResults=1`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const thumb = data?.items?.[0]?.volumeInfo?.imageLinks?.thumbnail;
        const secureThumb = thumb ? thumb.replace(/^http:/, 'https:') : null;
        imageUrlCache[title] = secureThumb;
        if (secureThumb) {
          setCoverState({ key: coverKey, uri: secureThumb, failed: false });
        }
      })
      .catch(() => {
        imageUrlCache[title] = null;
      });
    return () => {
      cancelled = true;
    };
  }, [title, initialUri, coverKey]);

  if (currentCoverState.uri && !currentCoverState.failed) {
    return (
      <View style={styles.coverFrame}>
        <Image
          source={{ uri: currentCoverState.uri }}
          style={styles.coverImage}
          resizeMode="cover"
          onError={() => {
            if (isbn && currentCoverState.uri?.includes('ndlsearch')) {
              setCoverState({
                key: coverKey,
                uri: `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`,
                failed: false,
              });
            } else {
              setCoverState((previous) =>
                previous.key === coverKey ? { ...previous, failed: true } : previous
              );
            }
          }}
        />
      </View>
    );
  }

  return (
    <View style={[styles.fallbackCover, { backgroundColor: palette.bg, borderColor: palette.accent + '44' }]}>
      <View style={[styles.spineStrip, { backgroundColor: palette.accent }]} />
      <Text style={[styles.badgeText, { color: palette.accent }]} numberOfLines={1}>
        {palette.badge}
      </Text>
      <Text style={[styles.coverTitle, { color: palette.accent }]} numberOfLines={3}>
        {title.replace(/[:：].*$/, '')}
      </Text>
    </View>
  );
};

const styles = createAutoDarkStyleSheet(StyleSheet.create({
  coverFrame: {
    width: 68,
    height: 94,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  fallbackCover: {
    width: 68,
    height: 94,
    borderRadius: 8,
    borderWidth: 1,
    paddingLeft: 9,
    paddingRight: 5,
    paddingVertical: 6,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  spineStrip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  badgeText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  coverTitle: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 13,
  },
}));

export default BookCoverThumb;
