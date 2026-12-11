/* eslint-disable */
// Intercepta o download de média do WhatsApp via rede + clique no documento.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const PROFILE = process.env.WA_PROFILE || path.join(require('os').tmpdir(), 'opencode', 'wa-profile');
const OUT = path.join(__dirname, '..', 'FilmesConteudo', 'extracao', 'Fidel Vado', 'documentos');

const JOBS = [
  { name: 'polyglots-bible-study-book-of-mark.pdf', re: /polyglots bible study book of mark_/i, ext: '.pdf' },
  { name: 'Fast-and-Pray-40-days.docx', re: /Fast and Pray \(1\)/i, ext: '.docx' },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome',
    headless: false,
    viewport: { width: 1400, height: 900 },
    acceptDownloads: true,
    locale: 'pt-PT',
  });
  const page = ctx.pages()[0] || (await ctx.newPage());

  const captured = [];
  page.on('response', async (res) => {
    try {
      const ct = res.headers()['content-type'] || '';
      const url = res.url();
      if (/mms\.whatsapp|media-message|download/i.test(url) || /octet-stream|pdf|officedocument/.test(ct)) {
        const len = Number(res.headers()['content-length'] || 0);
        if (len > 50000 || /mms|media/i.test(url)) {
          captured.push({ url: url.slice(0, 120), ct, len, status: res.status() });
          console.log('RESP', res.status(), ct, len, url.slice(0, 100));
          if (res.status() === 200 && len > 100000) {
            const buf = await res.body().catch(() => null);
            if (buf && buf.length > 100000) {
              const job = JOBS.find((j) => j.re.test(decodeURIComponent(url)) || (j.ext === '.pdf' && /pdf|document/i.test(url + ct)) || (j.ext === '.docx' && /docx|document/i.test(url + ct)));
              const dest = path.join(OUT, job ? job.name : 'whatsapp-asset-' + Date.now() + (ct.includes('pdf') ? '.pdf' : '.bin'));
              if (!fs.existsSync(dest) || fs.statSync(dest).size < buf.length) {
                fs.writeFileSync(dest, buf);
                console.log('WROTE', dest, buf.length);
              }
            }
          }
        }
      }
    } catch (e) {
      /* ignore */
    }
  });

  await page.goto('https://web.whatsapp.com/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#pane-side', { timeout: 90000 });
  await page.waitForTimeout(3000);
  const f = page.locator('span[title*="Fidel"]').first();
  if (await f.count()) await f.click();
  await page.waitForTimeout(4000);

  for (const job of JOBS) {
    const dest = path.join(OUT, job.name);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
      console.log('já existe', job.name);
      continue;
    }

    // Encontra a linha do documento
    const rows = page.locator('#main [role="row"]');
    const n = await rows.count();
    let rowIdx = -1;
    for (let i = 0; i < n; i++) {
      const t = (await rows.nth(i).innerText().catch(() => '')) || '';
      if (job.re.test(t)) {
        rowIdx = i;
        break;
      }
    }
    if (rowIdx < 0) {
      console.log('row não encontrada', job.name);
      continue;
    }
    console.log('row', rowIdx, job.name);

    const row = rows.nth(rowIdx);
    // Tenta vários pontos de clique dentro da linha
    const points = [
      row.locator('[data-testid="document-icon"], [data-icon*="document"]').first(),
      row.locator('div[class*="message-in"] , div[class*="message-out"]').first(),
      row.locator('div').nth(2),
      row,
    ];
    let opened = false;
    for (const pt of points) {
      if (!(await pt.count())) continue;
      try {
        await pt.first().click({ force: true, timeout: 4000 });
        opened = true;
        console.log('clicou', await pt.first().evaluate((e) => e.tagName + '.' + (e.className || '').toString().slice(0, 40)));
        break;
      } catch {
        /* next */
      }
    }
    if (!opened) {
      console.log('sem clique');
      continue;
    }
    await page.waitForTimeout(2500);

    // Dump overlay
    const overlay = await page.evaluate(() => {
      const els = [...document.querySelectorAll('[data-testid], [aria-label], [data-icon], button')];
      return els
        .filter((e) => /download|baixar|guardar|save|document|pdf|docx/i.test((e.getAttribute('aria-label') || '') + (e.getAttribute('data-testid') || '') + (e.getAttribute('data-icon') || '') + (e.innerText || '')))
        .slice(0, 30)
        .map((e) => ({
          tag: e.tagName,
          al: e.getAttribute('aria-label'),
          ti: e.getAttribute('data-testid'),
          di: e.getAttribute('data-icon'),
          t: (e.innerText || '').slice(0, 40),
        }));
    });
    console.log('overlay', JSON.stringify(overlay));

    // Clica em qualquer candidato a download no overlay
    const dlSel = [
      '[data-testid*="download"]',
      '[data-icon="download"]',
      '[aria-label*="Baixar"]',
      '[aria-label*="Download"]',
      '[aria-label*="baixar"]',
      'button[aria-label*="menu"]',
    ].join(', ');
    const dlBtn = page.locator(dlSel).last();
    if (await dlBtn.count()) {
      console.log('clicando download overlay');
      const wait = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
      await dlBtn.click({ force: true }).catch((e) => console.log(e.message.slice(0, 60)));
      const dl = await wait;
      if (dl) {
        try {
          const p = await dl.path();
          if (p && fs.existsSync(p)) fs.copyFileSync(p, dest);
          else await dl.saveAs(dest);
          console.log('SAVED', job.name, fs.statSync(dest).size);
        } catch (e) {
          console.log('save fail', e.message.slice(0, 80));
        }
      }
    }

    // Verifica se a rede captou
    await page.waitForTimeout(3000);
    if (!fs.existsSync(dest)) {
      // procura no OUT por ficheiros novos
      const files = fs.readdirSync(OUT);
      console.log('OUT agora', files);
    }

    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(800);
  }

  console.log('captured responses', captured.length);
  console.log('final OUT', fs.readdirSync(OUT));
  await ctx.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
