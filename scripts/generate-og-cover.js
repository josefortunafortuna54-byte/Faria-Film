// Gera public/og-cover.png (1200x630) para Open Graph / Twitter cards.
// Fundo escuro do site + logo centralizado (logo.png tem alpha).
// Uso: node scripts/generate-og-cover.js
const path = require("path");
const sharp = require("sharp");

const WIDTH = 1200;
const HEIGHT = 630;
const LOGO_WIDTH = 760;
const ROOT = path.join(__dirname, "..");
const LOGO = path.join(ROOT, "public", "logo.png");
const OUT = path.join(ROOT, "public", "og-cover.png");

const stars = Array.from({ length: 46 }, (_, i) => {
  const x = (i * 137) % WIDTH;
  const y = (i * 89) % HEIGHT;
  const r = i % 3 === 0 ? 1.6 : 1;
  const o = 0.12 + ((i * 7) % 40) / 100;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${o.toFixed(2)}"/>`;
}).join("");

const background = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="base" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0a1020"/>
      <stop offset="1" stop-color="#04060d"/>
    </linearGradient>
    <radialGradient id="blue" cx="0.85" cy="0.1" r="0.7">
      <stop offset="0" stop-color="#1e3a78" stop-opacity="0.75"/>
      <stop offset="1" stop-color="#1e3a78" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="red" cx="0.1" cy="0.95" r="0.7">
      <stop offset="0" stop-color="#e11d2e" stop-opacity="0.4"/>
      <stop offset="1" stop-color="#e11d2e" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.75"/>
    </radialGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#e11d2e" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#ffffff" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#e11d2e" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#base)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#blue)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#red)"/>
  <g>${stars}</g>
  <rect x="0" y="${HEIGHT - 6}" width="${WIDTH}" height="3" fill="url(#shine)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#vig)"/>
</svg>`;

async function main() {
  const backgroundBuffer = await sharp(Buffer.from(background)).png().toBuffer();
  const logo = await sharp(LOGO)
    .resize({ width: LOGO_WIDTH, withoutEnlargement: true })
    .png()
    .toBuffer();

  await sharp(backgroundBuffer)
    .composite([{ input: logo, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toFile(OUT);

  const meta = await sharp(OUT).metadata();
  if (meta.width !== WIDTH || meta.height !== HEIGHT) {
    throw new Error(`dimensões erradas: ${meta.width}x${meta.height}`);
  }

  console.log(`ok: ${OUT} (${meta.width}x${meta.height})`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
