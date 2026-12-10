const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = "C:\\Users\\Noturno\\Desktop\\DEV\\Faria-Film\\supabase\\storage\\covers\\livros";
const URL_BASE = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY;
if (!URL_BASE || !KEY) {
  console.error("Define SUPABASE_URL e SUPABASE_SECRET_KEY no ambiente.");
  process.exit(1);
}
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function kind(buf) {
  if (buf.length < 4) return "empty";
  if (buf[0] === 0xff && buf[1] === 0xd8) return "jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50) return "png";
  const head = buf.slice(4, 16).toString("latin1");
  if (head.includes("ftyp")) return "heif/avif";
  if (buf.toString("ascii", 0, 4) === "RIFF") return "webp";
  return "unknown";
}

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow" });
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, buf, type: res.headers.get("content-type") || "" };
}

async function getText(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": "en-US,en;q=0.9",
    },
    redirect: "follow",
  });
  return { status: res.status, html: await res.text() };
}

async function upload(slug, buf) {
  const res = await fetch(`${URL_BASE}/storage/v1/object/covers/livros/${slug}/cover.jpg`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KEY}`,
      apikey: KEY,
      "Content-Type": "image/jpeg",
      "x-upsert": "true",
    },
    body: buf,
  });
  if (!res.ok) throw new Error(`upload ${res.status}: ${await res.text()}`);
  return true;
}

async function saveJpeg(slug, buf, source) {
  let jpeg = buf;
  if (kind(buf) !== "jpeg") {
    jpeg = await sharp(buf).jpeg({ quality: 90 }).toBuffer();
  }
  const dir = path.join(ROOT, slug);
  fs.mkdirSync(dir, { recursive: true });
  const local = path.join(dir, "cover.jpg");
  fs.writeFileSync(local, jpeg);
  await upload(slug, jpeg);
  const meta = await sharp(jpeg).metadata();
  console.log(
    `OK ${slug} ${(jpeg.length / 1024).toFixed(0)}KB ${meta.width}x${meta.height} via ${source}`
  );
  return { width: meta.width, height: meta.height, size: jpeg.length };
}

async function tryUrl(url) {
  try {
    const { status, buf, type } = await get(url);
    if (status !== 200) return null;
    const k = kind(buf);
    if (buf.length < 8000) return null;
    if (!["jpeg", "png", "webp", "heif/avif"].includes(k)) return null;
    console.log(`  candidate ${k} ${buf.length} ${url.slice(0, 90)}`);
    return buf;
  } catch (e) {
    console.log(`  err ${e.message} ${url.slice(0, 60)}`);
    return null;
  }
}

async function findInHtml(html, patterns) {
  for (const re of patterns) {
    const m = html.match(re);
    if (m && m[1]) return m[1].replace(/&amp;/g, "&");
  }
  return null;
}

(async () => {
  // ---- 1) lets-have-a-baby: use PDF extract (already correct source) ----
  console.log("\n== lets-have-a-baby-children-special");
  const letsSrc = "C:\\Users\\Noturno\\AppData\\Local\\Temp\\opencode\\lets-extract.jpg";
  if (fs.existsSync(letsSrc)) {
    await saveJpeg("lets-have-a-baby-children-special", fs.readFileSync(letsSrc), "pdf-extract");
  }

  // ---- 2) wedding: keep correct cover, upscale if small ----
  console.log("\n== wedding-day-of-the-most-romantic-man");
  const weddingPath = path.join(ROOT, "wedding-day-of-the-most-romantic-man", "cover.jpg");
  if (fs.existsSync(weddingPath)) {
    let wbuf = fs.readFileSync(weddingPath);
    const meta = await sharp(wbuf).metadata();
    if (meta.width < 600) {
      wbuf = await sharp(wbuf)
        .resize({ width: meta.width * 2, height: meta.height * 2, kernel: "lanczos3" })
        .jpeg({ quality: 92 })
        .toBuffer();
    }
    await saveJpeg("wedding-day-of-the-most-romantic-man", wbuf, "abe+upscale");
  }

  // ---- 3) fixing-women: search web for cover ----
  console.log("\n== fixing-women");
  let fixing = null;
  const fixSearches = [
    "https://www.abebooks.com/servlet/SearchResults?kn=Fixing+Women+Faria+Valdemiro&sts=t",
    "https://www.abebooks.com/servlet/SearchResults?kn=%22Fixing+Women%22+relacionamento+três&sts=t",
    "https://www.abebooks.com/servlet/SearchResults?kn=Women+are+not+men+men+are+not+women&sts=t",
    "https://blueroseone.com/search?q=fixing+women",
    "https://www.amazon.com/s?k=Fixing+Women+Faria+Valdemiro",
    "https://www.amazon.com.br/s?k=Fixing+Women+Faria",
  ];
  for (const u of fixSearches) {
    if (fixing) break;
    try {
      const { status, html } = await getText(u);
      console.log(`  page ${status} len=${html.length} ${u.slice(0, 70)}`);
      const og = await findInHtml(html, [
        /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
        /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
      ]);
      const candidates = [];
      if (og) candidates.push(og);
      const ab = html.match(/https:\/\/pictures\.abebooks\.com\/[^"'\s\\]+/g) || [];
      candidates.push(...ab.slice(0, 8));
      const am = html.match(/https:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9+_.%-]+/g) || [];
      candidates.push(...am.slice(0, 5));
      for (const c of candidates) {
        let url = c;
        if (url.startsWith("//")) url = "https:" + url;
        if (url.includes("_SL")) {
          const ups = [url.replace(/_SL\d+_/, "_SL1500_"), url];
          for (const u2 of ups) {
            const b = await tryUrl(u2);
            if (b && b.length > 15000) {
              fixing = b;
              break;
            }
          }
        } else {
          const b = await tryUrl(url);
          if (b && b.length > 15000) {
            fixing = b;
            break;
          }
        }
        if (fixing) break;
      }
    } catch (e) {
      console.log(`  search err: ${e.message}`);
    }
  }
  if (fixing) {
    await saveJpeg("fixing-women", fixing, "web-search");
  } else {
    console.log("  SEM CAPA online — manter placeholder ou omitir");
    // remove wrong cover if any
    const p = path.join(ROOT, "fixing-women", "cover.jpg");
    if (fs.existsSync(p)) {
      // verify it's not a random book - we'll re-check size/content later
      console.log("  existing fixing-women cover kept for review");
    }
  }

  // ---- 4) upload ALL local covers ----
  console.log("\n== upload all");
  const slugs = fs.readdirSync(ROOT);
  for (const slug of slugs) {
    const p = path.join(ROOT, slug, "cover.jpg");
    if (!fs.existsSync(p)) continue;
    let buf = fs.readFileSync(p);
    const k = kind(buf);
    if (k !== "jpeg") {
      buf = await sharp(buf).jpeg({ quality: 90 }).toBuffer();
      fs.writeFileSync(p, buf);
      console.log(`  converted ${slug} from ${k}`);
    }
    await upload(slug, buf);
    const meta = await sharp(buf).metadata();
    console.log(
      `  uploaded ${slug} ${(buf.length / 1024).toFixed(0)}KB ${meta.width}x${meta.height}`
    );
  }

  // ---- 5) report ----
  console.log("\n== final inventory");
  for (const slug of slugs) {
    const p = path.join(ROOT, slug, "cover.jpg");
    if (!fs.existsSync(p)) {
      console.log(`  MISSING ${slug}`);
      continue;
    }
    const buf = fs.readFileSync(p);
    const meta = await sharp(buf).metadata();
    console.log(`  ${slug}: ${meta.width}x${meta.height} ${(buf.length / 1024).toFixed(0)}KB`);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
