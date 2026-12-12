import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface WebArticleReaderProps {
  url: string;
  title?: string;
  university?: string;
  source?: string;
}

function cleanExtractedText(raw: string): string {
  return raw
    .replace(/^Title:.*$/gm, '')
    .replace(/^URL Source:.*$/gm, '')
    .replace(/^Markdown Content:\s*/gm, '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function WebArticleReader({ url, title, university, source }: WebArticleReaderProps) {
  const [loading, setLoading] = useState(true);
  const [articleText, setArticleText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    let cancelled = false;

    async function fetchArticle() {
      setLoading(true);
      setArticleText('');
      setErrorMsg('');

      try {
        // 1st: Jina Reader (CORS対応・記事本文抽出)
        const cleanUrl = url.replace(/^https?:\/\//, '');
        const res = await fetch('https://r.jina.ai/http://' + cleanUrl, {
          headers: { Accept: 'text/plain' },
        });
        if (res.ok) {
          const text = await res.text();
          const cleaned = cleanExtractedText(text);
          if (!cancelled && cleaned.length > 120) {
            setArticleText(cleaned);
            setLoading(false);
            return;
          }
        }
      } catch (_e) {
        // fallbackへ進む
      }

      try {
        // 2nd: AllOrigins フォールバック
        const res2 = await fetch('https://api.allorigins.win/get?url=' + encodeURIComponent(url));
        if (res2.ok) {
          const json = await res2.json();
          const html: string = json?.contents || '';
          const stripped = html
            .replace(/<script[\s\S]*?<\/script>/gi, '')
            .replace(/<style[\s\S]*?<\/style>/gi, '')
            .replace(/<[^>]+>/g, '\n')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
          if (!cancelled && stripped.length > 120) {
            setArticleText(stripped);
            setLoading(false);
            return;
          }
        }
      } catch (_e2) {
        // エラー表示へ
      }

      if (!cancelled) {
        setErrorMsg('このサイトは自動本文抽出が制限されています。下のボタンから元記事を開いてお読みください。');
        setLoading(false);
      }
    }

    if (url) {
      void fetchArticle();
    } else {
      setLoading(false);
      setErrorMsg('記事URLが見つかりませんでした。');
    }

    return () => {
      cancelled = true;
    };
  }, [url]);

  const openOriginal = () => {
    if (typeof window !== 'undefined' && url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topBarHint} numberOfLines={1}>
          {source ? `[${source}] ` : ''}リーダービュー表示中（レイアウト崩れ時は右のボタンから元記事へ）
        </Text>
        <TouchableOpacity onPress={openOriginal} style={styles.openBtn}>
          <Text style={styles.openBtnText}>元記事を別タブで開く ↗</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#0F766E" />
          <Text style={styles.loadingText}>体験記の本文を読み込み中...</Text>
        </View>
      ) : articleText ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.articleCard}>
            {university ? <Text style={styles.uniBadge}>{university}</Text> : null}
            {title ? <Text style={styles.articleTitle}>{title}</Text> : null}
            <View style={styles.divider} />
            <Text selectable style={styles.bodyText}>
              {articleText}
            </Text>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.centerBox}>
          <View style={styles.fallbackCard}>
            <Text style={styles.fallbackTitle}>{title || '体験記記事'}</Text>
            <Text style={styles.fallbackDesc}>{errorMsg}</Text>
            <TouchableOpacity onPress={openOriginal} style={styles.fallbackBtn}>
              <Text style={styles.fallbackBtnText}>元記事を新しいタブで開く ↗</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EEF2F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    gap: 12,
  },
  topBarHint: {
    flex: 1,
    fontSize: 12,
    color: '#475569',
  },
  openBtn: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  openBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#475569',
    fontWeight: '600',
  },
  scrollContent: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  articleCard: {
    width: '100%',
    maxWidth: 820,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 28,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  uniBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#CCFBF1',
    color: '#0F766E',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 10,
  },
  articleTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 30,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 18,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 28,
    color: '#1E293B',
  },
  fallbackCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    gap: 12,
  },
  fallbackTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  fallbackDesc: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
  },
  fallbackBtn: {
    marginTop: 6,
    backgroundColor: '#0F766E',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  fallbackBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});