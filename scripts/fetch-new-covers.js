/* eslint-disable */
const https = require('https');
const fs = require('fs');
const path = require('path');

function get(url) {
  return new Promise((res, rej) => {
    https
      .get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }, (r) => {
        const c = [];
        r.on('data', (d) => c.push(d));
        r.on('end', () => res({ status: r.statusCode, b: Buffer.concat(c), ct: r.headers['content-type'] || '' }));
      })
      .on('error', rej);
  });
}

function save(buf, o) {
  fs.mkdirSync(path.dirname(o), { recursive: true });
  fs.writeFileSync(o, buf);
  console.log('saved', o, buf.length);
}

(async () => {
  // Polyglot hi-res
  for (const u of [
    'https://m.media-amazon.com/images/I/71Vr7QUHFNL._SL1500_.jpg',
    'https://m.media-amazon.com/images/I/71Vr7QUHFNL.jpg',
  ]) {
    try {
      const r = await get(u);
      if (r.status === 200 && r.b.length > 10000) {
        save(r.b, 'supabase/storage/covers/livros/polyglots-bible-study-book-of-mark/cover.jpg');
        break;
      }
    } catch (e) {
      console.log('fail', u, e.message);
    }
  }

  // 40 Days — scrape Amazon + fallbacks
  const dest40 = 'supabase/storage/covers/livros/40-days-nights-prayer-fast-full-moon/cover.jpg';
  const candidates = [];
  try {
    const html = await get('https://www.amazon.com/dp/9371391421');
    const body = html.b.toString('utf8');
    candidates.push(...[...new Set(body.match(/https:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9%+\-]+\.jpg/g) || [])]);
    candidates.push(...[...new Set(body.match(/https:\/\/images-na\.ssl-images-amazon\.com\/images\/P\/[^"'\s]+\.jpg/g) || [])]);
  } catch (e) {
    console.log('amazon scrape fail', e.message);
  }
  candidates.push(
    'https://covers.openlibrary.org/b/isbn/9789371391426-L.jpg',
    'https://covers.openlibrary.org/b/isbn/9371391421-L.jpg',
    'https://images-na.ssl-images-amazon.com/images/P/9371391421.01._SCLZZZZZZZ_SX500_.jpg'
  );
  for (const u of candidates) {
    try {
      const r = await get(u.replace(/&amp;/g, '&'));
      console.log('try', u, r.status, r.b.length, r.ct);
      if (r.status === 200 && r.b.length > 8000 && /image/.test(r.ct)) {
        save(r.b, dest40);
        break;
      }
    } catch (e) {
      console.log('fail', u, e.message);
    }
  }
})();
