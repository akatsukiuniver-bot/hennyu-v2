import fs from 'node:fs';
import path from 'node:path';

const OUTPUT_PATH = path.resolve('public/latest-articles.json');
const LOCAL_ZENPEN_PATH = path.resolve('src/data/zenpenArticles.json');

// タイトル・本文から大学名・年度・TOEICスコアを抽出するパーサー
const UNIVERSITY_KEYWORDS = [
  '東京大学', '京都大学', '大阪大学', '東北大学', '名古屋大学', '九州大学', '北海道大学',
  '東京科学大学', '東京工業大学', '一橋大学', '筑波大学', '神戸大学', '横浜国立大学',
  '千葉大学', '電気通信大学', '東京農工大学', 'お茶の水女子大学', '大阪公立大学',
  '京都工芸繊維大学', '名古屋工業大学', '九州工業大学', '豊橋技術科学大学', '長岡技術科学大学',
  '広島大学', '岡山大学', '金沢大学', '新潟大学', '熊本大学', '信州大学', '静岡大学',
  '岐阜大学', '三重大学', '群馬大学', '宇都宮大学', '茨城大学', '埼玉大学', '東京都立大学',
  '早稲田大学', '慶應義塾大学', '東京理科大学', '明治大学', '青山学院大学', '立教大学',
  '中央大学', '法政大学', '同志社大学', '立命館大学', '関西学院大学', '関西大学'
];

function extractUniversity(text) {
  for (const uni of UNIVERSITY_KEYWORDS) {
    if (text.includes(uni)) return uni;
  }
  const m = text.match(/([一-龥ぁ-んァ-ヶ]{2,10}大学)/);
  return m ? m[1] : '';
}

function extractToeic(text) {
  const m = text.match(/TOEIC[^0-9]{0,12}([3-9][0-9]{2})/i);
  if (!m) return undefined;
  const score = Number(m[1]);
  return score >= 300 && score <= 990 ? score : undefined;
}

function extractYear(text, pubDate) {
  const m = text.match(/(202[0-9]|203[0-9])年?/);
  if (m) return Number(m[1]);
  if (pubDate) {
    const d = new Date(pubDate);
    if (!Number.isNaN(d.getTime())) return d.getFullYear();
  }
  return new Date().getFullYear();
}

function decodeXml(str) {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// note RSS から編入体験記を取得
async function fetchNoteRss(tag) {
  const url = `https://note.com/hashtag/${encodeURIComponent(tag)}/rss`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 HennyuAppBot/1.0' } });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
    const results = [];

    for (const match of items) {
      const block = match[1];
      const title = decodeXml((block.match(/<title>([\s\S]*?)<\/title>/)?.[1]) || '');
      const link = decodeXml((block.match(/<link>([\s\S]*?)<\/link>/)?.[1]) || '');
      const desc = decodeXml((block.match(/<description>([\s\S]*?)<\/description>/)?.[1]) || '');
      const pubDate = decodeXml((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]) || '');

      const combined = `${title} ${desc}`;
      // 体験記・合格記らしい記事に絞る
      if (!/体験記|合格|編入|受験記|不合格/.test(combined)) continue;

      const university = extractUniversity(combined);
      if (!university) continue;

      results.push({
        id: `note_auto_${Buffer.from(link).toString('base64url').slice(0, 20)}`,
        title,
        university,
        url: link,
        source: 'note',
        year: extractYear(combined, pubDate),
        toeic: extractToeic(combined),
        isPassed: !/不合格|落ちました/.test(title),
        summary: desc.slice(0, 140),
        fetchedAt: new Date().toISOString(),
      });
    }
    return results;
  } catch (e) {
    console.warn(`[note RSS warning] ${tag}:`, e.message);
    return [];
  }
}

// ZENPEN サイトマップ / 体験記一覧から新着記事を取得
async function fetchZenpenNewArticles(existingUrls) {
  const candidates = [
    'https://zenpen-kosen.com/sitemap.xml',
    'https://zenpen-kosen.com/post-sitemap.xml',
  ];
  const newUrls = new Set();

  for (const smUrl of candidates) {
    try {
      const res = await fetch(smUrl, { headers: { 'User-Agent': 'Mozilla/5.0 HennyuAppBot/1.0' } });
      if (!res.ok) continue;
      const xml = await res.text();
      const locs = [...xml.matchAll(/<loc>(https:\/\/zenpen-kosen\.com\/[^<]+)<\/loc>/g)].map((m) => m[1].trim());
      for (const u of locs) {
        if (u.includes('/post-hennyu/') && !existingUrls.has(u)) {
          newUrls.add(u);
        }
      }
    } catch (e) {
      console.warn(`[ZENPEN sitemap warning] ${smUrl}:`, e.message);
    }
  }

  const results = [];
  // 1回の実行で最大30件まで詳細取得
  for (const url of [...newUrls].slice(0, 30)) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 HennyuAppBot/1.0' } });
      if (!res.ok) continue;
      const html = await res.text();
      const titleRaw = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '';
      const title = decodeXml(titleRaw).replace(/\s*[\|｜]\s*ZENPEN.*$/i, '').trim();
      const bodyText = decodeXml(html).slice(0, 4000);
      const university = extractUniversity(`${title} ${bodyText}`);

      if (!title || !university) continue;

      results.push({
        id: `zenpen_auto_${Buffer.from(url).toString('base64url').slice(0, 20)}`,
        title,
        university,
        url,
        source: 'ZENPEN',
        year: extractYear(`${title} ${bodyText}`),
        toeic: extractToeic(bodyText),
        isPassed: !/不合格/.test(title),
        summary: bodyText.slice(0, 140),
        fetchedAt: new Date().toISOString(),
      });
    } catch (e) {
      console.warn(`[ZENPEN page warning] ${url}:`, e.message);
    }
  }
  return results;
}

async function main() {
  let previousRemote = [];
  if (fs.existsSync(OUTPUT_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(OUTPUT_PATH, 'utf8'));
      if (Array.isArray(parsed.articles)) previousRemote = parsed.articles;
    } catch {}
  }

  const existingUrls = new Set(previousRemote.map((a) => a.url));
  if (fs.existsSync(LOCAL_ZENPEN_PATH)) {
    try {
      const localZenpen = JSON.parse(fs.readFileSync(LOCAL_ZENPEN_PATH, 'utf8'));
      for (const a of localZenpen) {
        if (a?.url) existingUrls.add(a.url);
      }
    } catch {}
  }

  const [note1, note2, zenpenNew] = await Promise.all([
    fetchNoteRss('大学編入'),
    fetchNoteRss('高専編入'),
    fetchZenpenNewArticles(existingUrls),
  ]);

  const mergedMap = new Map();
  for (const item of [...previousRemote, ...zenpenNew, ...note1, ...note2]) {
    if (!item?.url) continue;
    if (!mergedMap.has(item.url)) {
      mergedMap.set(item.url, item);
    }
  }

  const finalArticles = [...mergedMap.values()];
  const payload = {
    updatedAt: new Date().toISOString(),
    count: finalArticles.length,
    articles: finalArticles,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`Saved ${finalArticles.length} articles to ${OUTPUT_PATH}`);
}

main();
