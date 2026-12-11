/* eslint-disable */
// Extrai mensagens novas do WhatsApp Web via Playwright.
// Uso: node scripts/whatsapp-extract.js [nome-do-chat] [quantidade]
// Primeira corrida: escaneia o QR (perfil guardado em .wa-profile).

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const PROFILE_DIR = process.env.WA_PROFILE || path.join(require('os').tmpdir(), 'opencode', 'wa-profile');
const OUT_DIR = path.join(__dirname, '..', 'FilmesConteudo', 'extracao', 'Fidel Vado', 'whatsapp');
const chatName = process.argv[2] || 'Fidel';
const wanted = parseInt(process.argv[3] || '40', 10);

(async () => {
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    channel: 'chrome',
    headless: false,
    viewport: { width: 1280, height: 900 },
    locale: 'pt-PT',
  });
  const page = context.pages()[0] || (await context.newPage());

  await page.goto('https://web.whatsapp.com/', { waitUntil: 'domcontentloaded' });

  // Espera login (símbolo de chat ou QR desaparecer)
  console.log('A espera de login/QR...');
  await page.waitForSelector('canvas[aria-label="Scan QR code"]', { state: 'detached', timeout: 180000 })
    .catch(() => console.log('Aviso: QR ainda visível, pode não estar logado.'));
  await page.waitForSelector('[data-testid="chat-list"]', { timeout: 60000 })
    .catch(() => console.log('Aviso: chat-list não encontrado ainda.'));
  await page.waitForTimeout(3000);

  // Procura o chat
  const search = page.locator('[contenteditable="true"][data-tab="3"], div[contenteditable="true"][title*="Pesquisar"], [data-testid="chat-list-search"]').first();
  if (await search.count()) {
    await search.click().catch(() => {});
    await search.type(chatName, { delay: 80 });
    await page.waitForTimeout(2000);
  }

  // Abre o chat com o nome indicado
  const chat = page.locator(`[role="row"]:has-text("${chatName}")`).first();
  const chatAlt = page.locator(`span[title="${chatName}"]`).first();
  if (await chat.count()) await chat.click();
  else if (await chatAlt.count()) await chatAlt.click();
  else console.log(`Chat "${chatName}" não encontrado directamente, a extrair chat aberto...`);

  await page.waitForTimeout(2500);

  // Rolar para cima para carregar mais mensagens
  const pane = page.locator('#main').first();
  for (let i = 0; i < 5; i++) {
    await pane.press('Home').catch(() => {});
    await page.mouse.move(640, 450);
    await page.mouse.wheel(0, -3000);
    await page.waitForTimeout(600);
  }

  // Extrai mensagens
  const messages = await page.$$eval('#main [role="row"]', (rows) => {
    const out = [];
    for (const row of rows) {
      const text = (row.innerText || '').trim();
      if (!text) continue;
      // linhas de data/hora isoladas e meta ficam para trás
      if (/^\d{1,2}[:.]\d{2}$/.test(text)) continue;
      out.push(text);
    }
    return out;
  });

  const tail = messages.slice(-wanted);
  const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outFile = path.join(OUT_DIR, `mensagens-${stamp}.md`);
  const body = `# WhatsApp — ${chatName}\n\n> Extraído: ${new Date().toISOString()}\n> Total linhas: ${messages.length}; últimas: ${tail.length}\n\n` +
    tail.map((m, i) => `## ${i + 1}\n\n${m}`).join('\n\n');
  fs.writeFileSync(outFile, body, 'utf8');

  console.log(`OK: ${tail.length} mensagens -> ${outFile}`);
  await context.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
