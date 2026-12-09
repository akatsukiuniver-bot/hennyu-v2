import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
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

export type InspirationCategory = '大学編入' | '新たな挑戦' | '留学・海外';

export interface WebArticleItem {
  id: string;
  category: InspirationCategory;
  badgeColor: string;
  sourceName: string;
  title: string;
  summary: string;
  url: string;
  tags: string[];
  isCustom?: boolean;
  imageUrl?: string;
  isTodayPickup?: boolean;
  isRssNew?: boolean;
  publishedDate?: string;
}

interface Props {
  isDarkTheme?: boolean;
}

const BOOKMARK_STORAGE_KEY = 'hennyu_web_article_bookmarks_v1';
const CUSTOM_ARTICLES_STORAGE_KEY = 'hennyu_web_article_custom_v1';

// 各カテゴリおよび常設記事向けに、すべて異なるUnsplash画像URLを合計20枚用意
const UNSPLASH_IMAGE_POOL: Record<InspirationCategory, string[]> = {
  '大学編入': [
    'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80', // 1
    'https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80', // 2
    'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80', // 3
    'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&auto=format&fit=crop&q=80', // 4
    'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&auto=format&fit=crop&q=80', // 5
    'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&auto=format&fit=crop&q=80', // 6
    'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&auto=format&fit=crop&q=80', // 7
  ],
  '新たな挑戦': [
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80', // 8
    'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&auto=format&fit=crop&q=80', // 9
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&auto=format&fit=crop&q=80', // 10
    'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&auto=format&fit=crop&q=80', // 11
    'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80', // 12
    'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800&auto=format&fit=crop&q=80', // 13
    'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop&q=80', // 14
  ],
  '留学・海外': [
    'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&auto=format&fit=crop&q=80', // 15
    'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&auto=format&fit=crop&q=80', // 16
    'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop&q=80', // 17
    'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=800&auto=format&fit=crop&q=80', // 18
    'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80', // 19 (念のためカテゴリ別予備)
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop&q=80', // 20
  ],
};

// 記事リストに対して、すでに使用された heroImage (imageUrl) を記録して被らないように自動割り当てする関数
const assignUniqueImages = (articles: WebArticleItem[]): WebArticleItem[] => {
  const usedImages = new Set<string>();
  const categoryPoolIndex: Record<InspirationCategory, number> = {
    '大学編入': 0,
    '新たな挑戦': 0,
    '留学・海外': 0,
  };

  return articles.map((article) => {
    const cat = article.category || '大学編入';
    const pool = UNSPLASH_IMAGE_POOL[cat] || UNSPLASH_IMAGE_POOL['大学編入'];

    // もし既存のimageUrlがまだ使われていなければそれを採用、すでに使われていればプールから未使用のものを選ぶ
    let assignedUrl = article.imageUrl;
    if (!assignedUrl || usedImages.has(assignedUrl)) {
      // プールから未使用のものを探す
      let found = false;
      for (let i = 0; i < pool.length; i++) {
        const candidate = pool[(categoryPoolIndex[cat] + i) % pool.length];
        if (!usedImages.has(candidate)) {
          assignedUrl = candidate;
          categoryPoolIndex[cat] = (categoryPoolIndex[cat] + i + 1) % pool.length;
          found = true;
          break;
        }
      }
      // もしカテゴリプールがすべて使われていたら全体のプールや汎用プールから探す
      if (!found) {
        const allPools = Object.values(UNSPLASH_IMAGE_POOL).flat();
        for (const candidate of allPools) {
          if (!usedImages.has(candidate)) {
            assignedUrl = candidate;
            found = true;
            break;
          }
        }
        if (!found) {
          assignedUrl = pool[0]; // フォールバック
        }
      }
    }

    if (assignedUrl) {
      usedImages.add(assignedUrl);
    }

    return {
      ...article,
      imageUrl: assignedUrl,
    };
  });
};

// 確実にページが開く公式トップ・ハブURLに整理された記事・ポータルリンク一覧（アイキャッチ画像つき）
const CURATED_WEB_ARTICLES: WebArticleItem[] = assignUniqueImages([
  {
    id: 'web_kosen_shinro',
    category: '大学編入',
    badgeColor: '#0D9488',
    sourceName: '国立高等専門学校機構（KOSEN）公式',
    title: '国立高等専門学校機構 公式ポータルサイト（進路・教育情報）',
    summary: '全国の国立高専卒業生の進路データや、大学編入学・専攻科進学に関する総合的な公式案内。',
    url: 'https://www.kosen-k.go.jp/',
    tags: ['高専機構公式', '編入実績', '進路データ'],
    imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'web_nagaoka_transfer',
    category: '大学編入',
    badgeColor: '#0F766E',
    sourceName: '長岡技術科学大学 入試情報',
    title: '長岡技術科学大学 学部入試・編入学情報サイト',
    summary: '高専からの第3年次編入学における入試概要、カリキュラム、実践的技術科学教育の解説。',
    url: 'https://www.nagaokaut.ac.jp/nyuushi/',
    tags: ['技科大', '3年次編入', '長期インターン'],
    imageUrl: 'https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'web_tut_transfer',
    category: '大学編入',
    badgeColor: '#0284C7',
    sourceName: '豊橋技術科学大学 受験生向け情報',
    title: '豊橋技術科学大学 入試・受験生ポータルサイト',
    summary: '高専生に絶大な人気の豊橋技科大における編入試験募集要項や入試情報のポータル。',
    url: 'https://www.tut.ac.jp/exam/',
    tags: ['過去問公開', '募集要項', '工学系編入'],
    imageUrl: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'web_note_hennyu',
    category: '大学編入',
    badgeColor: '#0891B2',
    sourceName: 'note（ノート）公式ハッシュタグ',
    title: '大学編入の体験記・合格体験談まとめ（note）',
    summary: '全国の先輩たちが執筆したリアルな編入試験対策ノートや、過去問の取り組み方を検索・閲覧。',
    url: 'https://note.com/hashtag/%E5%A4%A7%E5%AD%A6%E7%B7%A8%E5%85%A5',
    tags: ['note体験記', '合格体験談', '勉強法'],
    imageUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'web_tobitate_kosen',
    category: '留学・海外',
    badgeColor: '#EA580C',
    sourceName: '文部科学省 トビタテ！留学JAPAN',
    title: 'トビタテ！留学JAPAN 公式ポータルサイト',
    summary: '返済不要の奨学金を活用して海外大学や現地企業へ挑戦する理系学生・高専生の公式支援プログラム。',
    url: 'https://tobitate-mext.jasso.go.jp/',
    tags: ['トビタテ！留学JAPAN', '体験談', '返済不要奨学金'],
    imageUrl: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'web_jasso_ryugaku',
    category: '留学・海外',
    badgeColor: '#D97706',
    sourceName: 'JASSO 日本学生支援機構',
    title: '海外留学支援サイト｜交換留学・奨学金ガイド',
    summary: '大学編入後の交換留学や短期研究留学に向けた奨学金制度、語学試験情報をまとめた公式ポータル。',
    url: 'https://ryugaku.jasso.go.jp/',
    tags: ['交換留学', '奨学金ガイド', '海外大学'],
    imageUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'web_dcon_kosen',
    category: '新たな挑戦',
    badgeColor: '#4F46E5',
    sourceName: '高専DCON 公式サイト',
    title: '高専DCON（ディープラーニングコンテスト）',
    summary: '高専生がディープラーニングを活用したものづくりと事業化・起業に挑む日本最高峰のコンテスト。',
    url: 'https://dcon.ai/',
    tags: ['AI・深層学習', '高専発起業', 'DCON'],
    imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'web_ipa_mitou',
    category: '新たな挑戦',
    badgeColor: '#7C3AED',
    sourceName: 'IPA 独立行政法人 情報処理推進機構',
    title: '未踏IT人材発掘・育成事業 公式ポータル',
    summary: '突出したアイデアと技術を持つ若手クリエイタ・開発者を支援する国家プロジェクトの公式ページ。',
    url: 'https://www.ipa.go.jp/',
    tags: ['IPA未踏', '研究開発', 'イノベーション'],
    imageUrl: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'web_jst_portal',
    category: '新たな挑戦',
    badgeColor: '#6D28D9',
    sourceName: 'JST 科学技術振興機構',
    title: 'JST 公式ホームページ（科学技術・研究支援）',
    summary: '最先端の科学技術や若手研究者・学生向けの挑戦的研究プログラム・支援制度を発信するポータル。',
    url: 'https://www.jst.go.jp/',
    tags: ['最先端研究', '大学院進学', '研究支援制度'],
    imageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&auto=format&fit=crop&q=80',
  },
]);


const CATEGORIES: Array<'すべて' | InspirationCategory> = [
  'すべて',
  '大学編入',
  '新たな挑戦',
  '留学・海外',
];

// ドメイン抽出ヘルパー
const getDomainFromUrl = (urlStr: string): string => {
  try {
    const parsed = new URL(urlStr);
    return parsed.hostname;
  } catch {
    const match = urlStr.match(/^https?:\/\/([^/?#]+)(?:[/?#]|$)/i);
    return match ? match[1] : 'example.com';
  }
};

// カテゴリに応じたフォールバック用アイコン名（@expo/vector-icons Ionicons）
const getFallbackIconName = (category: InspirationCategory): string => {
  switch (category) {
    case '大学編入':
      return 'school-outline';
    case '留学・海外':
      return 'airplane-outline';
    case '新たな挑戦':
      return 'rocket-outline';
    default:
      return 'globe-outline';
  }
};


// 日替わり・最新記事のフォールバックプール
const FALLBACK_TODAY_ARTICLES: WebArticleItem[] = assignUniqueImages([
  {
    id: 'fb_1',
    category: '大学編入',
    badgeColor: '#0D9488',
    sourceName: 'note #大学編入 特選記事',
    title: '【高専からの大学編入】数学・物理・専門科目の効率的な過去問演習と合格スケジュール',
    summary: '編入試験で合格点を取るために過去問を何年分解くべきか、合格者が実践した復習ノートの作り方を徹底解説。',
    url: 'https://note.com/hashtag/%E5%A4%A7%E5%AD%A6%E7%B7%A8%E5%85%A5',
    tags: ['編入対策', '過去問演習', '合格体験談'],
    isRssNew: true,
    publishedDate: '今日新着',
  },
  {
    id: 'fb_2',
    category: '新たな挑戦',
    badgeColor: '#4F46E5',
    sourceName: '高専ロボコン・DCON速報',
    title: '高専生が挑むディープラーニングと自律制御ロボット開発の最前線',
    summary: 'プログラミング未経験から始めた高専生が、全国大会やビジネスコンテストで入賞するまでのプロセスとチーム開発のコツ。',
    url: 'https://dcon.ai/',
    tags: ['ロボコン', 'DCON', 'プログラミング'],
    isRssNew: true,
    publishedDate: '今日新着',
  },
  {
    id: 'fb_3',
    category: '留学・海外',
    badgeColor: '#EA580C',
    sourceName: 'トビタテ！留学JAPAN 注目レポート',
    title: '高専生のための海外インターンシップ・短期留学体験レポート',
    summary: 'トビタテ生としてアメリカ・ヨーロッパの大学や研究機関に留学した高専生が語る、英語力向上と現地での挑戦。',
    url: 'https://tobitate-mext.jasso.go.jp/',
    tags: ['トビタテ', '海外留学', '理系英語'],
    isRssNew: true,
    publishedDate: '昨日配信',
  },
  {
    id: 'fb_4',
    category: '大学編入',
    badgeColor: '#0891B2',
    sourceName: '技科大・編入生キャリア支援',
    title: '豊橋技科大・長岡技科大への3年次編入後の大学院進学・就職実績まとめ',
    summary: '高専から技科大に編入した先輩たちの進路、大手メーカー・IT企業への就職活動や推薦枠の活用法を詳しく紹介。',
    url: 'https://www.tut.ac.jp/exam/',
    tags: ['技科大', '就職実績', '大学院進学'],
    isRssNew: false,
    publishedDate: '2日前',
  },
  {
    id: 'fb_5',
    category: '新たな挑戦',
    badgeColor: '#7C3AED',
    sourceName: 'IPA未踏・プログラミングコンテスト',
    title: '高専生エンジニアがIPA未踏事業に採択されるための企画書の書き方と開発手法',
    summary: '独自のソフトウェア開発やAI研究で未踏ジュニア・未踏IT人材発掘育成事業に採択された高専生のノウハウ。',
    url: 'https://www.ipa.go.jp/',
    tags: ['IPA未踏', 'ソフトウェア', '開発者'],
    isRssNew: false,
    publishedDate: '3日前',
  },
]);

// 簡易XMLパーサ（<item> タグから title, link, description, pubDate を抽出）
const parseRssXml = (xmlText: string, defaultCategory: InspirationCategory, sourceName: string): WebArticleItem[] => {
  const items: WebArticleItem[] = [];
  try {
    const itemMatches = xmlText.match(/<item>([\s\S]*?)<\/item>/gi);
    if (!itemMatches) return items;

    const unescapeXml = (str: string) => {
      // 1. 各種HTMLエンティティ（&lt;, &gt;, &amp;, &quot;, &#39;, &nbsp;）を先にデコードする
      let decoded = str
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/gi, ' ');

      // 2. デコードした後にHTMLタグをすべて除去する
      decoded = decoded.replace(/<[^>]+>/g, '');

      return decoded.trim();
    };

    for (let i = 0; i < itemMatches.length && i < 8; i++) {
      const raw = itemMatches[i];
      const titleMatch = raw.match(/<title>([\s\S]*?)<\/title>/i);
      const linkMatch = raw.match(/<link>([\s\S]*?)<\/link>/i);
      const descMatch = raw.match(/<description>([\s\S]*?)<\/description>/i);
      const dateMatch = raw.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

      const title = titleMatch ? unescapeXml(titleMatch[1]).trim() : '';
      let link = linkMatch ? unescapeXml(linkMatch[1]).trim() : '';
      if (!link && linkMatch) {
        const hrefMatch = raw.match(/href="([^"]+)"/i);
        if (hrefMatch) link = hrefMatch[1];
      }
      const summary = descMatch ? unescapeXml(descMatch[1]).trim() : '高専生の編入・挑戦・留学に関する最新ニュース';
      const pubDateRaw = dateMatch ? dateMatch[1].trim() : '';

      if (title && link) {
        let category: InspirationCategory = defaultCategory;
        if (/留学|トビタテ|海外|TOEFL|IELTS/i.test(title)) category = '留学・海外';
        else if (/ロボコン|DCON|未踏|AI|プログラミング|開発|起業/i.test(title)) category = '新たな挑戦';
        else if (/編入|受験|過去問|高専|技科大|大学/i.test(title)) category = '大学編入';

        const badgeColors: Record<InspirationCategory, string> = {
          '大学編入': '#0D9488',
          '新たな挑戦': '#4F46E5',
          '留学・海外': '#EA580C',
        };

        items.push({
          id: `rss_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 4)}`,
          category,
          badgeColor: badgeColors[category],
          sourceName,
          title,
          summary: summary.length > 90 ? summary.substring(0, 90) + '...' : summary,
          url: link,
          tags: [category, sourceName.includes('note') ? 'note新着' : 'GoogleNews'],
          isRssNew: true,
          publishedDate: pubDateRaw ? '本日配信' : '新着',
          imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
        });
      }
    }
  } catch {}
  return items;
};

// 今日をシードにしたシャッフル関数 (Fisher-Yates with date seed)
const getDailyShuffledArticles = (articles: WebArticleItem[]): WebArticleItem[] => {
  const todayStr = new Date().toISOString().slice(0, 10);
  let seed = 0;
  for (let i = 0; i < todayStr.length; i++) {
    seed = (seed * 31 + todayStr.charCodeAt(i)) % 1000000007;
  }
  const arr = [...articles];
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483647;
    const j = Math.floor((seed / 2147483647) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};


export default function HomeInspirationSection({ isDarkTheme = false }: Props) {
  const [activeMainTab, setActiveMainTab] = useState<'daily' | 'curated'>('daily');
  const [selectedCategory, setSelectedCategory] = useState<'すべて' | InspirationCategory>('すべて');
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [customArticles, setCustomArticles] = useState<WebArticleItem[]>([]);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const [rssArticles, setRssArticles] = useState<WebArticleItem[]>([]);

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newCategory, setNewCategory] = useState<InspirationCategory>('大学編入');
  const [newSummary, setNewSummary] = useState('');

  const fetchRssFeeds = async () => {
    try {
      const feeds = [
        { url: 'https://note.com/hashtag/%E5%A4%A7%E5%AD%A6%E7%B7%A8%E5%85%A5/rss', cat: '大学編入' as InspirationCategory, name: 'note #大学編入' },
        { url: 'https://news.google.com/rss/search?q=%E9%AB%98%E5%B0%82+%E5%A4%A7%E5%AD%A6%E7%B7%A8%E5%85%A5&hl=ja&gl=JP&ceid=JP:ja', cat: '大学編入' as InspirationCategory, name: 'GoogleNews(高専編入)' },
        { url: 'https://news.google.com/rss/search?q=%E9%AB%98%E5%B0%82+DCON+%E3%83%AD%E3%83%9C%E3%82%B3%E3%83%B3+%E6%9C%AA%E8%B8%A8&hl=ja&gl=JP&ceid=JP:ja', cat: '新たな挑戦' as InspirationCategory, name: 'GoogleNews(高専挑戦)' },
        { url: 'https://news.google.com/rss/search?q=%E9%AB%98%E5%B0%82+%E7%95%99%E5%AD%A6+%E3%83%88%E3%83%93%E3%82%BF%E3%83%86&hl=ja&gl=JP&ceid=JP:ja', cat: '留学・海外' as InspirationCategory, name: 'GoogleNews(高専留学)' },
      ];

      const results = await Promise.allSettled(
        feeds.map(async (f) => {
          const res = await fetch(f.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
          const text = await res.text();
          return parseRssXml(text, f.cat, f.name);
        })
      );

      let combined: WebArticleItem[] = [];
      results.forEach((r) => {
        if (r.status === 'fulfilled' && Array.isArray(r.value)) {
          combined = [...combined, ...r.value];
        }
      });

      if (combined.length > 0) {
        const uniqueMap = new Map<string, WebArticleItem>();
        combined.forEach((item) => {
          if (!uniqueMap.has(item.url)) uniqueMap.set(item.url, item);
        });
        const finalRss = Array.from(uniqueMap.values());
        setRssArticles(assignUniqueImages(finalRss));
      }
    } catch {}
  };

  useEffect(() => {
    (async () => {
      try {
        const [rawBookmarks, rawCustom] = await Promise.all([
          AsyncStorage.getItem(BOOKMARK_STORAGE_KEY),
          AsyncStorage.getItem(CUSTOM_ARTICLES_STORAGE_KEY),
        ]);
        if (rawBookmarks) {
          const parsed = JSON.parse(rawBookmarks);
          if (Array.isArray(parsed)) setBookmarkedIds(parsed);
        }
        if (rawCustom) {
          const parsed = JSON.parse(rawCustom);
          if (Array.isArray(parsed)) setCustomArticles(parsed);
        }
      } catch {}
    })();

    setTimeout(() => {
      fetchRssFeeds();
    }, 0);
  }, []);

  const toggleBookmark = async (id: string) => {
    const next = bookmarkedIds.includes(id)
      ? bookmarkedIds.filter((item) => item !== id)
      : [...bookmarkedIds, id];
    setBookmarkedIds(next);
    try {
      await AsyncStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const openWebArticle = async (article: WebArticleItem) => {
    try {
      const supported = await Linking.canOpenURL(article.url);
      if (supported) {
        await Linking.openURL(article.url);
      } else {
        Alert.alert('リンクを開けません', article.url);
      }
    } catch {
      Alert.alert('エラー', 'ブラウザでURLを開けませんでした。');
    }
  };

  const openGoogleTopicSearch = async (query: string) => {
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    try {
      await Linking.openURL(searchUrl);
    } catch {}
  };

  const handleAddCustomArticle = async () => {
    const title = newTitle.trim();
    const url = newUrl.trim();
    if (!title || !url) {
      Alert.alert('入力エラー', '記事タイトルとURL（https://...）を入力してください。');
      return;
    }
    if (!/^https?:\/\//i.test(url)) {
      Alert.alert('URL形式エラー', 'https:// または http:// から始まるURLを入力してください。');
      return;
    }
    const badgeMap: Record<InspirationCategory, string> = {
      '大学編入': '#0D9488',
      '新たな挑戦': '#4F46E5',
      '留学・海外': '#EA580C',
    };
    const item: WebArticleItem = {
      id: `custom_art_${Date.now()}`,
      category: newCategory,
      badgeColor: badgeMap[newCategory],
      sourceName: getDomainFromUrl(url),
      title,
      summary: newSummary.trim() || '自分で保存したWeb記事・募集要項リンク',
      url,
      tags: ['保存リンク', newCategory],
      isCustom: true,
      imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
    };
    const next = [item, ...customArticles];
    setCustomArticles(next);
    try {
      await AsyncStorage.setItem(CUSTOM_ARTICLES_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    setNewTitle('');
    setNewUrl('');
    setNewSummary('');
    setAddModalVisible(false);
  };

  const handleDeleteCustomArticle = async (id: string) => {
    const next = customArticles.filter((a) => a.id !== id);
    setCustomArticles(next);
    try {
      await AsyncStorage.setItem(CUSTOM_ARTICLES_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const dailyTabArticles = useMemo(() => {
    const combinedPool = rssArticles.length > 0 ? [...rssArticles, ...FALLBACK_TODAY_ARTICLES] : FALLBACK_TODAY_ARTICLES;
    const shuffled = getDailyShuffledArticles(combinedPool);
    const assigned = assignUniqueImages(shuffled);
    return assigned.map((item, idx) => ({
      ...item,
      isTodayPickup: idx === 0,
    }));
  }, [rssArticles]);

  const curatedTabArticles = useMemo(() => {
    return assignUniqueImages([...customArticles, ...CURATED_WEB_ARTICLES]);
  }, [customArticles]);

  const activeTabArticles = activeMainTab === 'daily' ? dailyTabArticles : curatedTabArticles;

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'すべて') return activeTabArticles;
    return activeTabArticles.filter((a) => a.category === selectedCategory);
  }, [activeTabArticles, selectedCategory]);

  return (
    <View style={styles.wrapper}>
      {/* 2つのメインタブ切り替えボタン (横並び2分割) */}
      <View style={[styles.mainTabContainer, isDarkTheme && styles.mainTabContainerDark, { marginHorizontal: 16 }]}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setActiveMainTab('daily')}
          style={[
            styles.mainTabBtn,
            activeMainTab === 'daily' && styles.mainTabBtnActive,
            activeMainTab === 'daily' && isDarkTheme && styles.mainTabBtnActiveDark,
          ]}
        >
          <Text style={{ fontSize: 16, color: activeMainTab === 'daily' ? (isDarkTheme ? '#10B981' : '#0D9488') : (isDarkTheme ? '#94A3B8' : '#64748B') }}>📰</Text>
          <Text
            style={[
              styles.mainTabText,
              isDarkTheme && styles.textMuted,
              activeMainTab === 'daily' && styles.mainTabTextActive,
              activeMainTab === 'daily' && isDarkTheme && styles.textLight,
            ]}
          >
            日替わり・最新記事
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setActiveMainTab('curated')}
          style={[
            styles.mainTabBtn,
            activeMainTab === 'curated' && styles.mainTabBtnActive,
            activeMainTab === 'curated' && isDarkTheme && styles.mainTabBtnActiveDark,
          ]}
        >
          <Text style={{ fontSize: 16, color: activeMainTab === 'curated' ? (isDarkTheme ? '#10B981' : '#0D9488') : (isDarkTheme ? '#94A3B8' : '#64748B') }}>🔖</Text>
          <Text
            style={[
              styles.mainTabText,
              isDarkTheme && styles.textMuted,
              activeMainTab === 'curated' && styles.mainTabTextActive,
              activeMainTab === 'curated' && isDarkTheme && styles.textLight,
            ]}
          >
            常設・公式ガイド
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[
                styles.filterChip,
                isDarkTheme && styles.filterChipDark,
                active && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  isDarkTheme && styles.textMuted,
                  active && styles.filterChipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.cardList}>
        {filteredArticles.map((article) => {
          const isSaved = bookmarkedIds.includes(article.id);
          const domain = getDomainFromUrl(article.url);
          const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
          const hasError = imageErrors[article.id];

          return (
            <TouchableOpacity
              key={article.id}
              activeOpacity={0.85}
              onPress={() => openWebArticle(article)}
              style={[styles.articleCard, isDarkTheme && styles.articleCardDark]}
            >
              {/* アイキャッチ画像またはフォールバック */}
              <View style={styles.thumbnailContainer}>
                {article.imageUrl && !hasError ? (
                  <Image
                    source={{ uri: article.imageUrl }}
                    style={styles.thumbnailImage}
                    onError={() =>
                      setImageErrors((prev) => ({ ...prev, [article.id]: true }))
                    }
                  />
                ) : (
                  <View
                    style={[
                      styles.fallbackThumbnail,
                      { backgroundColor: article.badgeColor + '22' },
                    ]}
                  >
                    <Text style={{ fontSize: 36, color: article.badgeColor }}>📰</Text>
                    <Text style={[styles.fallbackCategoryLabel, { color: article.badgeColor }]}>
                      {article.category}
                    </Text>
                  </View>
                )}
                <View style={styles.thumbnailBadgeOverlay}>
                  <View style={[styles.categoryBadge, { backgroundColor: article.badgeColor }]}>
                    <Text style={styles.categoryBadgeText}>{article.category}</Text>
                  </View>
                  {article.isTodayPickup && (
                    <View style={styles.pickupBadge}>
                      <Text style={{ fontSize: 10, color: "#FFFFFF" }}>📰</Text>
                      <Text style={styles.pickupBadgeText}>今日のピックアップ</Text>
                    </View>
                  )}
                  {article.isRssNew && !article.isTodayPickup && (
                    <View style={styles.newBadge}>
                      <Text style={styles.newBadgeText}>新着</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* カード本体情報 */}
              <View style={styles.cardContent}>
                <View style={styles.cardTopRow}>
                  <View style={styles.sourceInfoRow}>
                    <Image
                      source={{ uri: faviconUrl }}
                      style={styles.siteFavicon}
                    />
                    <Text
                      style={[styles.sourceNameText, isDarkTheme && styles.textMuted]}
                      numberOfLines={1}
                    >
                      {article.sourceName}
                    </Text>
                    {article.publishedDate && (
                      <Text style={styles.publishedDateText}>・{article.publishedDate}</Text>
                    )}
                  </View>
                  <View style={styles.actionButtonsRow}>
                    <TouchableOpacity
                      onPress={() => toggleBookmark(article.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.bookmarkBtn}
                    >
                      <Text style={[styles.bookmarkText, isSaved && styles.bookmarkTextSaved]}>
                        {isSaved ? '★' : '☆'}
                      </Text>
                    </TouchableOpacity>
                    {article.isCustom && (
                      <TouchableOpacity
                        onPress={() => handleDeleteCustomArticle(article.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Text style={styles.deleteText}>削除</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                <Text style={[styles.articleTitle, isDarkTheme && styles.textLight]} numberOfLines={2}>
                  {article.title}
                </Text>
                <Text
                  style={[styles.articleSubtitle, isDarkTheme && styles.textMuted]}
                  numberOfLines={2}
                >
                  {article.summary}
                </Text>

                <View style={styles.cardFooterRow}>
                  <View style={styles.tagRow}>
                    {article.tags.map((tag) => (
                      <View
                        key={tag}
                        style={[styles.tagPill, isDarkTheme && styles.tagPillDark]}
                      >
                        <Text style={[styles.tagText, isDarkTheme && styles.textMuted]}>
                          #{tag}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <View style={[styles.openBrowserBadge, { borderColor: article.badgeColor }]}>
                    <Text style={[styles.openBrowserText, { color: article.badgeColor }]}>
                      Webで読む ↗
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.searchShortcutBox, isDarkTheme && styles.articleCardDark]}>
        <Text style={[styles.searchShortcutTitle, isDarkTheme && styles.textLight]}>
          最新の体験記・募集情報をWebで探す
        </Text>
        <View style={styles.searchChipRow}>
          {[
            { label: '高専 大学編入 体験記 note', q: '高専 大学編入 体験記 site:note.com' },
            { label: '高専 トビタテ留学 体験談', q: '高専 トビタテ 留学 体験談' },
            { label: '編入後 大学院 研究室 選び方', q: '高専 大学編入 研究室 選び方' },
          ].map((item) => (
            <TouchableOpacity
              key={item.label}
              onPress={() => openGoogleTopicSearch(item.q)}
              style={styles.searchShortcutChip}
            >
              <Text style={styles.searchShortcutChipText}>{item.label} ↗</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <Modal
        visible={addModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, isDarkTheme && styles.articleCardDark]}>
            <Text style={[styles.modalTitle, isDarkTheme && styles.textLight]}>
              ネット記事・募集要項URLをホームに追加
            </Text>

            <Text style={styles.inputLabel}>カテゴリ</Text>
            <View style={styles.modalCatRow}>
              {(['大学編入', '新たな挑戦', '留学・海外'] as InspirationCategory[]).map((cat) => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setNewCategory(cat)}
                  style={[
                    styles.modalCatChip,
                    newCategory === cat && styles.modalCatChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modalCatText,
                      newCategory === cat && styles.modalCatTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>記事タイトル</Text>
            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="例: 〇〇大学 編入合格体験記（note）"
              placeholderTextColor="#94A3B8"
              style={[styles.input, isDarkTheme && styles.inputDark]}
            />

            <Text style={styles.inputLabel}>URL（https://...）</Text>
            <TextInput
              value={newUrl}
              onChangeText={setNewUrl}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://note.com/..."
              placeholderTextColor="#94A3B8"
              style={[styles.input, isDarkTheme && styles.inputDark]}
            />

            <Text style={styles.inputLabel}>メモ・概要（任意）</Text>
            <TextInput
              value={newSummary}
              onChangeText={setNewSummary}
              placeholder="参考になった勉強法や志望研究室のメモ"
              placeholderTextColor="#94A3B8"
              style={[styles.input, isDarkTheme && styles.inputDark]}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                onPress={() => setAddModalVisible(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleAddCustomArticle} style={styles.modalSaveBtn}>
                <Text style={styles.modalSaveText}>ホームに貼り付ける</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = createAutoDarkStyleSheet(
  StyleSheet.create({
    wrapper: {
      marginTop: 18,
      gap: 10,
    },
    mainTabContainer: {
      flexDirection: 'row',
      backgroundColor: '#F1F5F9',
      borderRadius: 10,
      padding: 4,
      gap: 4,
      borderWidth: 1,
      borderColor: '#E2E8F0',
    },
    mainTabContainerDark: {
      backgroundColor: '#1E293B',
      borderColor: '#334155',
    },
    mainTabBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 9,
      paddingHorizontal: 6,
      borderRadius: 8,
      gap: 6,
    },
    mainTabBtnActive: {
      backgroundColor: '#FFFFFF',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 2,
      elevation: 2,
    },
    mainTabBtnActiveDark: {
      backgroundColor: '#0F172A',
    },
    mainTabText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#64748B',
    },
    mainTabTextActive: {
      color: '#0D9488',
      fontWeight: '800',
    },
    pickupBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#F59E0B',
      paddingHorizontal: 6,
      paddingVertical: 2.5,
      borderRadius: 6,
      gap: 3,
      marginTop: 4,
    },
    pickupBadgeText: {
      color: '#FFFFFF',
      fontSize: 9.5,
      fontWeight: '800',
    },
    newBadge: {
      backgroundColor: '#EF4444',
      paddingHorizontal: 6,
      paddingVertical: 2.5,
      borderRadius: 6,
      marginTop: 4,
    },
    newBadgeText: {
      color: '#FFFFFF',
      fontSize: 9.5,
      fontWeight: '800',
    },
    publishedDateText: {
      fontSize: 11,
      color: '#94A3B8',
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    eyebrow: {
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1,
      color: '#0D9488',
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: '#0F172A',
      marginTop: 2,
    },
    addLinkBtn: {
      backgroundColor: '#0D9488',
      paddingHorizontal: 16,
      paddingVertical: 6,
      borderRadius: 8,
    },
    addLinkBtnText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '800',
    },
    textLight: {
      color: '#F8FAFC',
    },
    textMuted: {
      color: '#94A3B8',
    },
    filterRow: {
      gap: 8,
      paddingVertical: 2,
    paddingHorizontal: 16,
    },
    filterChip: {
      paddingHorizontal: 13,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: '#F1F5F9',
      borderWidth: 1,
      borderColor: '#E2E8F0',
    },
    filterChipDark: {
      backgroundColor: '#1E293B',
      borderColor: '#334155',
    },
    filterChipActive: {
      backgroundColor: '#0F172A',
      borderColor: '#0F172A',
    },
    filterChipText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#475569',
    },
    filterChipTextActive: {
      color: '#FFFFFF',
    },
    cardList: {
      gap: 11,
    },
    articleCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: 14,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: '#E2E8F0',
    marginHorizontal: 16,
    },
    articleCardDark: {
      backgroundColor: '#1E293B',
      borderColor: '#334155',
    },
    thumbnailContainer: {
      height: 125,
      width: '100%',
      backgroundColor: '#F1F5F9',
      position: 'relative',
    },
    thumbnailImage: {
      width: '100%',
      height: '100%',
    },
    fallbackThumbnail: {
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    fallbackCategoryLabel: {
      fontSize: 11,
      fontWeight: '800',
    },
    thumbnailBadgeOverlay: {
      position: 'absolute',
      top: 10,
      left: 10,
    },
    cardContent: {
      padding: 14,
      gap: 8,
    },
    cardTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    sourceInfoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flex: 1,
    },
    siteFavicon: {
      width: 22,
      height: 22,
      borderRadius: 4,
      backgroundColor: '#F1F5F9',
    },
    actionButtonsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    categoryBadge: {
      paddingHorizontal: 16,
      paddingVertical: 3,
      borderRadius: 6,
    },
    categoryBadgeText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '800',
    },
    sourceNameText: {
      fontSize: 11,
      color: '#64748B',
      fontWeight: '700',
      flex: 1,
    },
    bookmarkBtn: {
      paddingHorizontal: 4,
    },
    bookmarkText: {
      fontSize: 16,
      fontWeight: '700',
      color: '#94A3B8',
    },
    bookmarkTextSaved: {
      color: '#F59E0B',
    },
    deleteText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#DC2626',
    },
    articleTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: '#0F172A',
      lineHeight: 21,
    },
    articleSubtitle: {
      fontSize: 12,
      color: '#475569',
      lineHeight: 18,
    },
    urlPreviewText: {
      fontSize: 10.5,
      color: '#0284C7',
    },
    cardFooterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 2,
      gap: 8,
    },
    tagRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 5,
      flex: 1,
    },
    tagPill: {
      backgroundColor: '#F8FAFC',
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 5,
      borderWidth: 1,
      borderColor: '#E2E8F0',
    },
    tagPillDark: {
      backgroundColor: '#0F172A',
      borderColor: '#334155',
    },
    tagText: {
      fontSize: 10,
      fontWeight: '600',
      color: '#64748B',
    },
    openBrowserBadge: {
      borderWidth: 1,
      borderRadius: 7,
      paddingHorizontal: 16,
      paddingVertical: 3,
    },
    openBrowserText: {
      fontSize: 11,
      fontWeight: '800',
    },
    searchShortcutBox: {
      backgroundColor: '#F8FAFC',
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: '#E2E8F0',
      gap: 8,
    },
    searchShortcutTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: '#334155',
    },
    searchChipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    searchShortcutChip: {
      backgroundColor: '#EEF2FF',
      paddingHorizontal: 16,
      paddingVertical: 6,
      borderRadius: 8,
    },
    searchShortcutChipText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#4F46E5',
    },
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
    modalTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: '#0F172A',
    },
    inputLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: '#475569',
      marginTop: 4,
    },
    modalCatRow: {
      flexDirection: 'row',
      gap: 6,
    },
    modalCatChip: {
      paddingHorizontal: 16,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: '#F1F5F9',
    },
    modalCatChipActive: {
      backgroundColor: '#0D9488',
    },
    modalCatText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#475569',
    },
    modalCatTextActive: {
      color: '#FFFFFF',
    },
    input: {
      borderWidth: 1,
      borderColor: '#CBD5E1',
      borderRadius: 9,
      paddingHorizontal: 16,
      paddingVertical: 8,
      fontSize: 13,
      color: '#0F172A',
      backgroundColor: '#FFFFFF',
    },
    inputDark: {
      backgroundColor: '#0F172A',
      borderColor: '#475569',
      color: '#F8FAFC',
    },
    modalBtnRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 10,
    },
    modalCancelBtn: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: 9,
      backgroundColor: '#F1F5F9',
      alignItems: 'center',
    },
    modalCancelText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#475569',
    },
    modalSaveBtn: {
      flex: 2,
      paddingVertical: 11,
      borderRadius: 9,
      backgroundColor: '#0D9488',
      alignItems: 'center',
    },
    modalSaveText: {
      fontSize: 13,
      fontWeight: '800',
      color: '#FFFFFF',
    },
  }),
);
