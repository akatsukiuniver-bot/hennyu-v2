import zenpenArticles from './zenpenArticles.json';
import noteArticles from './noteArticles.json';
import onlineHennyuArticles from './onlineHennyuArticles.json';
import otherArticles from './otherArticles.json';

export interface ArticleItem {
  id: string;
  title: string;
  university: string;
  url: string;
  source: 'ZENPEN' | 'note' | 'オンライン編入学院' | 'その他' | string;
  toeicScore?: number | null;
  articleYear?: number | null;
  isRecent3Years?: boolean;
  isPassed?: boolean;
  author?: string;
  handleName?: string;
  samePersonKey?: string;
  content?: string;
  summary?: string;
  [key: string]: any;
}

/**
 * ぜんぺんやnote等の体験記データから同一人物の重複レコードを1件に統合する共通関数
 * 
 * 判定条件:
 * a) 「合格大学（または志望先）」「受験年度・卒業年」「TOEICスコア」の主要属性が一致する
 * b) 著者名・ハンドルネーム・タイトル・本文に共通の固有情報や相互URLが含まれる
 * c) 明示的な同一人物キー（samePersonKey等）が一致する
 * 
 * 統合処理:
 * - TOEICスコアが二重カウントされないよう1件にまとめ、情報量が多い方をベースにする。
 * - 掲載元が両方分かるよう source や元URL等を統合・保持する。
 */
export function deduplicateExperiences(articles: ArticleItem[]): ArticleItem[] {
  if (!Array.isArray(articles) || articles.length === 0) {
    return [];
  }

  // ソース名の正規化ヘルパー（ZENPEN/ぜんぺん、note等）
  const normalizeSource = (src?: string): string => {
    if (!src) return '';
    const upper = src.toUpperCase();
    if (upper.includes('ZENPEN') || src.includes('ぜんぺん')) return 'ZENPEN';
    if (upper.includes('NOTE') || src.includes('ノート')) return 'note';
    return src;
  };

  // テキストから固有IDやハッシュ、URLのパス部分（noteのIDやzenpenのハッシュ等）を抽出
  const extractUniqueIdentifiers = (art: ArticleItem): string[] => {
    const ids: string[] = [];
    const textToCheck = `${art.url || ''} ${art.title || ''} ${art.content || ''} ${art.summary || ''} ${art.author || ''} ${art.handleName || ''}`;
    
    // note.com/.../n/xxxx のxxxx部分や zenpen-kosen.com/.../post-hennyu/xxxx のxxxx部分を抽出
    const urlMatches = textToCheck.match(/(?:note\.com\/[^/]+\/n\/|zenpen-kosen\.com\/[^/]+\/post-hennyu\/)([a-zA-Z0-9_-]+)/g);
    if (urlMatches) {
      urlMatches.forEach(m => ids.push(m));
    }

    // 著者名やハンドルネームの正規化
    const authorName = (art.author || art.handleName || '').trim().toLowerCase();
    if (authorName && authorName.length >= 2) {
      ids.push(`author:${authorName}`);
    }

    return ids;
  };

  const groups: ArticleItem[][] = [];

  for (const article of articles) {
    let matchedGroup: ArticleItem[] | null = null;

    for (const group of groups) {
      const representative = group[0];

      // 判定 c) 明示的な同一人物キー（samePersonKey等）が一致する
      if (article.samePersonKey && representative.samePersonKey && article.samePersonKey === representative.samePersonKey) {
        matchedGroup = group;
        break;
      }

      // ソースが異なる（または同じでも）同一人物判定を行う
      const src1 = normalizeSource(representative.source);
      const src2 = normalizeSource(article.source);

      // 判定 b) 著者名・ハンドルネーム・タイトル・本文に共通の固有情報や相互URLが含まれる
      const repIds = extractUniqueIdentifiers(representative);
      const artIds = extractUniqueIdentifiers(article);
      const hasCommonId = repIds.length > 0 && artIds.length > 0 && repIds.some(id => artIds.includes(id));

      const repAuthor = (representative.author || representative.handleName || '').trim();
      const artAuthor = (article.author || article.handleName || '').trim();
      const hasSameAuthor = repAuthor.length > 0 && repAuthor === artAuthor;

      // 判定 a) 「合格大学（または志望先）」「受験年度・卒業年」「TOEICスコア」の主要属性が一致する
      const univ1 = (representative.university || '').trim();
      const univ2 = (article.university || '').trim();
      const hasSameUniv = univ1.length > 0 && univ1 === univ2;

      const year1 = representative.articleYear ?? null;
      const year2 = article.articleYear ?? null;
      const hasSameYear = year1 !== null && year2 !== null && year1 === year2;

      const toeic1 = representative.toeicScore ?? null;
      const toeic2 = article.toeicScore ?? null;
      const hasSameToeic = toeic1 !== null && toeic2 !== null && toeic1 === toeic2;

      // 条件判定の組み合わせ
      // 1. 明示的ID一致 or 共通URL/固有ID一致 or 同一著者
      const isSamePersonByIdOrAuthor = hasCommonId || hasSameAuthor;

      // 2. 主要属性の一致 (大学 + 受験年度 + (TOEIC一致または双方スコアなし/片方あり))
      const isSameAttributes = hasSameUniv && hasSameYear && (hasSameToeic || (toeic1 === null && toeic2 === null));

      // ぜんぺん & note の組み合わせ、または一般の重複判定
      if (isSamePersonByIdOrAuthor || isSameAttributes) {
        matchedGroup = group;
        break;
      }
    }

    if (matchedGroup) {
      matchedGroup.push(article);
    } else {
      groups.push([article]);
    }
  }

  // 各グループを1件に統合
  return groups.map(group => {
    if (group.length === 1) {
      return group[0];
    }

    // 情報量（文字数やフィールドの充実度）が多い順にソートしてベースにする
    group.sort((a, b) => {
      const lenA = (a.content || '').length + (a.summary || '').length + (a.title || '').length;
      const lenB = (b.content || '').length + (b.summary || '').length + (b.title || '').length;
      return lenB - lenA;
    });

    const base = { ...group[0] };
    const sources = new Set<string>();
    const urls: string[] = [];
    const sourceDetails: any[] = [];

    group.forEach(art => {
      if (art.source) sources.add(art.source);
      if (art.url) urls.push(art.url);
      sourceDetails.push({ source: art.source, url: art.url, title: art.title });
    });

    // sourceの表現を整理（複数の掲載元がある場合は結合または配列・特殊文字列にするなど）
    const sourceArray = Array.from(sources);
    if (sourceArray.length > 1) {
      base.source = sourceArray.join(' / ');
    } else if (sourceArray.length === 1) {
      base.source = sourceArray[0];
    }

    // URLや元データの保持
    base.urls = urls;
    base.sourceDetails = sourceDetails;

    // TOEICスコアの統合（二重カウント防止：有効なスコアがあれば優先し、複数ある場合は最大値または最初に見つかった妥当な値）
    const validToeic = group.map(g => g.toeicScore).find(s => typeof s === 'number' && s > 0);
    if (validToeic !== undefined) {
      base.toeicScore = validToeic;
    }

    return base;
  });
}
