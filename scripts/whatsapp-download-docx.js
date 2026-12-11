/* eslint-disable */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const PROFILE = path.join(require('os').tmpdir(), 'opencode', 'wa-profile');
const OUT = path.join(__dirname, '..', 'FilmesConteudo', 'extracao', 'Fidel Vado', 'documentos');
const DEST = path.join(OUT, 'Fast-and-Pray-40-days.docx');

(async () => {
  if (fs.existsSync(DEST) && fs.statSync(DEST).size > 1000) {
    console.log('exists');
    return;
  }
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome',
    headless: false,
    viewport: { width: 1400, height: 900 },
    acceptDownloads: true,
  });
  const page = ctx.pages()[0] || (await ctx.newPage());
  await page.goto('https://web.whatsapp.com/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#pane-side', { timeout: 90000 });
  await page.waitForTimeout(4000);

  const tries = [
    () => page.locator('span[title*="Fidel"]').first().click({ timeout: 5000 }),
    () => page.locator('[role="row"]:has-text("Fidel")').first().click({ timeout: 5000 }),
    async () => {
      const s = page.locator('[contenteditable="true"][data-tab="3"]').first();
      await s.click();
      await s.type('Fidel', { delay: 60 });
      await page.waitForTimeout(2000);
      await page.locator('[role="row"]:has-text("Fidel")').first().click();
    },
  ];
  for (const t of tries) {
    try {
      await t();
      console.log('opened');
      break;
    } catch (e) {
      console.log('fail', e.message.slice(0, 60));
    }
  }
  await page.waitForTimeout(5000);
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, 4000);
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(2000);

  const has = await page.locator('#main').getByText(/Fast and Pray/).count();
  console.log('has Fast and Pray', has, 'main', await page.locator('#main').count());
  if (!has) {
    await ctx.close();
    return;
  }

  const thumb = page.locator('[data-testid="document-thumb"]').filter({ hasText: /Fast and Pray/ }).first();
  const text = page.locator('#main').getByText(/Fast and Pray/).first();
  const target = (await thumb.count()) ? thumb : text;
  console.log('clicking', (await thumb.count()) ? 'thumb' : 'text');

  const wait = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
  await target.click({ force: true });
  const dl = await wait;
  if (dl) {
    try {
      const p = await dl.path();
      if (p && fs.existsSync(p)) fs.copyFileSync(p, DEST);
      else await dl.saveAs(DEST);
      console.log('SAVED', fs.statSync(DEST).size);
    } catch (e) {
      console.log('save fail', e.message.slice(0, 100));
    }
  } else {
    await page.waitForTimeout(2500);
    const ov = await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid],[aria-label],[data-icon]')]
        .map((e) => ({
          ti: e.getAttribute('data-testid'),
          al: e.getAttribute('aria-label'),
          di: e.getAttribute('data-icon'),
        }))
        .filter((x) => /download|baixar|save|docx|menu|close|fechar/i.test((x.ti || '') + (x.al || '') + (x.di || '')))
        .slice(0, 30)
    );
    console.log('ov', JSON.stringify(ov));
    for (const sel of ['[data-icon="download"]', '[aria-label*="Baixar"]', '[aria-label*="Download"]', '[data-testid*="download"]', '[data-testid*="menu"]']) {
      const b = page.locator(sel).last();
      if (!(await b.count())) continue;
      console.log('try', sel);
      const w = page.waitForEvent('download', { timeout: 12000 }).catch(() => null);
      await b.click({ force: true }).catch(() => {});
      const d2 = await w;
      if (d2) {
        try {
          const p = await d2.path();
          if (p && fs.existsSync(p)) fs.copyFileSync(p, DEST);
          else await d2.saveAs(DEST);
          console.log('SAVED2', fs.statSync(DEST).size);
          break;
        } catch (e) {
          console.log(e.message.slice(0, 80));
        }
      }
      // menu item?
      const item = page.locator('[role="menuitem"]').filter({ hasText: /Baixar|Download/i }).first();
      if (await item.count()) {
        const w3 = page.waitForEvent('download', { timeout: 15000 }).catch(() => null);
        await item.click();
        const d3 = await w3;
        if (d3) {
          try {
            const p = await d3.path();
            if (p && fs.existsSync(p)) fs.copyFileSync(p, DEST);
            else await d3.saveAs(DEST);
            console.log('SAVED3', fs.statSync(DEST).size);
            break;
          } catch {}
        }
      }
      await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(400);
    }
  }

  console.log('final', fs.existsSync(DEST), fs.existsSync(DEST) ? fs.statSync(DEST).size : 0);
  await ctx.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
