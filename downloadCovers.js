const fs = require('fs');
const path = require('path');
const pw = require('playwright-core');

(async () => {
  fs.mkdirSync('assets/books', { recursive: true });
  const books = JSON.parse(fs.readFileSync('src/data/referenceBooks.json', 'utf8'));
  const browser = await pw.chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage();
  const imports = [];
  let ok = 0;

  for (const b of books) {
    let saved = false;
    try {
      const q = encodeURIComponent(b.title + ' 本 表紙 amazon');
      await page.goto('https://www.bing.com/images/search?q=' + q, {
        waitUntil: 'domcontentloaded',
        timeout: 15000,
      });
      await page.waitForTimeout(1200);
      const imgUrls = await page.evaluate(() =>
        [...document.querySelectorAll('a.iusc')]
          .map((a) => {
            try {
              return JSON.parse(a.getAttribute('m')).murl;
            } catch (e) {
              return null;
            }
          })
          .filter((u) => u && u.startsWith('http'))
      );

      for (const u of imgUrls.slice(0, 5)) {
        try {
          const res = await fetch(u, {
            headers: { 'User-Agent': 'Mozilla/5.0' },
            signal: AbortSignal.timeout(5000),
          });
          if (!res.ok) continue;
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length < 3000) continue;
          const file = 'book_' + b.id + '.jpg';
          fs.writeFileSync(path.join('assets/books', file), buf);
          imports.push(`  '${b.id}': require('../../assets/books/${file}'),`);
          saved = true;
          ok++;
          console.log('取得OK:', b.title);
          break;
        } catch (e) {}
      }
    } catch (e) {}
    if (!saved) console.log('取得スキップ:', b.title);
  }

  await browser.close();
  const ts = 'export const bookCovers: Record<string, any> = {\n' + imports.join('\n') + '\n};\n';
  fs.writeFileSync('src/data/bookCovers.ts', ts);
  console.log('完了！ローカル画像保存数:', ok, '/', books.length);
})();
