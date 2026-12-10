// Baixa/upload capas dos livros → supabase/storage/covers/livros/<slug>/cover.jpg
// 1) usa ficheiros locais já existentes
// 2) AbeBooks por ISBN (pictures.abebooks.com/isbn/<isbn>-us._SL1500_.jpg)
// 3) Google Books API por ISBN/título
// 4) og:image da URL da loja (quando acessível)
const fs = require("fs");
const path = require("path");

const URL_BASE = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY;
if (!URL_BASE || !KEY) {
  console.error("Define SUPABASE_URL e SUPABASE_SECRET_KEY no ambiente.");
  process.exit(1);
}
const OUT_ROOT = path.join(__dirname, "..", "supabase", "storage", "covers", "livros");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const BOOKS = [
  {
    slug: "god-against-mankind-against-machine",
    local: "god-against-mankind-against-machine/cover.jpg",
    isbn: "9789357410335",
    asin: "9357410333",
    url: "https://www.amazon.sg/Against-Mankind-Mungu-Dhidi-Wanadamu/dp/9357410333",
    title: "God Against Mankind Against Machine",
  },
  {
    slug: "threesome-god-husband-and-wife",
    local: "threesome-god-husband-and-wife/cover.jpg",
    url: "https://blueroseone.com/store/product/threesome-god-wife-and-husband-rosl7",
    title: "Threesome God Wife and Husband",
  },
  {
    slug: "the-ultimate-shortcut-to-heaven",
    isbn: "9781631297557",
    asin: "B08FCSYK54",
    url: "https://www.amazon.com.br/dp/B08FCSYK54",
    title: "The Ultimate Shortcut to Heaven",
  },
  {
    slug: "fixing-women",
    title: "Fixing Women Faria Valdemiro",
  },
  {
    slug: "wedding-day-of-the-most-romantic-man",
    isbn: "9789354725333",
    asin: "9354725333",
    url: "https://www.amazon.com/dp/9354725333",
    title: "Wedding Day of the Most Romantic Man That Ever Lived",
  },
  {
    slug: "last-virgin-of-the-world",
    local: "last-virgin-of-the-world/cover.jpg",
    isbn: "9789390396030",
    asin: "9390396034",
    url: "https://www.amazon.co.uk/Last-Virgin-World-D-I/dp/9390396034",
    title: "Last Virgin of the World Dating Doesnt Exist",
  },
  {
    slug: "marry-virgin-in-your-twenties",
    isbn: "9789371398244",
    asin: "9371398248",
    url: "https://www.amazon.com.br/dp/9371398248",
    title: "Marry Virgin in Your 20s Have Babies",
  },
  {
    slug: "osanda-a-princesa-bantu-africana",
    isbn: "9789370185098",
    asin: "9370185097",
    url: "https://www.amazon.com.br/dp/9370185097",
    title: "Osanda A Princesa Bantu Africana",
  },
  {
    slug: "learn-abc-countries-and-bible-sentences",
    isbn: "9789357410076",
    asin: "9357410074",
    url: "https://www.amazon.com/dp/9357410074",
    title: "Learn ABC with Names Countries and Bible Sentences",
  },
  {
    slug: "lets-have-a-baby-children-special",
    title: "Lets Have a Baby Children Special Fidelino",
  },
  {
    slug: "jesus-manual-of-life-family-unite",
    isbn: "9789370187375",
    asin: "9370187375",
    url: "https://www.abebooks.com/Jesus-Manual-Life--Family-Unite-Ges%C3%B9/32344930019/bd",
    title: "Jesus Manual of Life Family Unite",
  },
];

async function fetchBuffer(url, headers = {}) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, ...headers },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url.slice(0, 80)}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const type = (res.headers.get("content-type") || "").toLowerCase();
  if (!type.includes("image") && !isImage(buf)) {
    throw new Error(`nao e imagem (${type || "sem type"})`);
  }
  if (buf.length < 5000) throw new Error(`imagem pequena (${buf.length}B)`);
  return buf;
}

function isImage(buf) {
  if (buf.length < 4) return false;
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8) return true;
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50) return true;
  // WEBP
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return true;
  return false;
}

async function upload(bucket, objectPath, buf) {
  const res = await fetch(`${URL_BASE}/storage/v1/object/${bucket}/${objectPath}`, {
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
}

async function fromLocal(rel) {
  const p = path.join(OUT_ROOT, rel);
  if (!fs.existsSync(p)) return null;
  const buf = fs.readFileSync(p);
  if (!isImage(buf) || buf.length < 5000) return null;
  return buf;
}

async function fromAbe(isbn) {
  const clean = isbn.replace(/[^0-9Xx]/g, "");
  const candidates = [
    `https://pictures.abebooks.com/isbn/${clean}-us._SL1500_.jpg`,
    `https://pictures.abebooks.com/isbn/${clean}-us._SL500_.jpg`,
    `https://pictures.abebooks.com/isbn/${clean}-uk._SL1500_.jpg`,
    `https://pictures.abebooks.com/isbn/${clean}.jpg`,
  ];
  for (const u of candidates) {
    try {
      const buf = await fetchBuffer(u);
      console.log(`    abe ok ${u.slice(-50)}`);
      return buf;
    } catch {
      /* next */
    }
  }
  return null;
}

async function fromGoogleBooks(isbn, title) {
  try {
    if (isbn) {
      const r = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn.replace(/[^0-9Xx]/g, "")}`
      );
      const j = await r.json();
      const it = (j.items || [])[0];
      const link =
        it?.volumeInfo?.imageLinks?.thumbnail ||
        it?.volumeInfo?.imageLinks?.smallThumbnail;
      if (link) {
        const big = link.replace(/&edge=curl/, "").replace(/zoom=\d+/, "zoom=3");
        return await fetchBuffer(big);
      }
    }
  } catch (e) {
    console.log(`    gbooks isbn fail: ${e.message}`);
  }
  try {
    const r = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(title)}&maxResults=3`
    );
    const j = await r.json();
    for (const it of j.items || []) {
      const link =
        it?.volumeInfo?.imageLinks?.thumbnail ||
        it?.volumeInfo?.imageLinks?.smallThumbnail;
      if (!link) continue;
      try {
        const big = link.replace(/&edge=curl/, "").replace(/zoom=\d+/, "zoom=3");
        return await fetchBuffer(big);
      } catch {
        /* next item */
      }
    }
  } catch (e) {
    console.log(`    gbooks title fail: ${e.message}`);
  }
  return null;
}

async function fromStoreOg(url) {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    let img =
      html.match(
        /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i
      )?.[1] ||
      html.match(
        /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i
      )?.[1] ||
      html.match(
        /https:\/\/m\.media-amazon\.com\/images\/I\/[^"'\s]+_SL\d+_\.(?:jpg|png)/
      )?.[0] ||
      html.match(
        /https:\/\/pictures\.abebooks\.com\/[^"'\s]+\.(?:jpg|jpeg|png)/i
      )?.[0];
    if (!img) return null;
    if (img.startsWith("//")) img = "https:" + img;
    img = img.replace(/&amp;/g, "&");
    return await fetchBuffer(img);
  } catch (e) {
    console.log(`    og fail: ${e.message}`);
    return null;
  }
}

async function fromAbeSearch(title) {
  try {
    const u = `https://www.abebooks.com/servlet/SearchResults?kn=${encodeURIComponent(
      title
    )}&sts=t`;
    const res = await fetch(u, { headers: { "User-Agent": UA }, redirect: "follow" });
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(/https:\/\/pictures\.abebooks\.com\/[^"'\s\\]+/g);
    if (!m) return null;
    for (const cand of m.slice(0, 5)) {
      try {
        const buf = await fetchBuffer(cand);
        console.log(`    abe-search ok`);
        return buf;
      } catch {
        /* next */
      }
    }
  } catch (e) {
    console.log(`    abe-search fail: ${e.message}`);
  }
  return null;
}

function toJpeg(buf) {
  // guarda como-is; browsers aceitam png/webp com extensao .jpg na pratica,
  // mas renomeamos content-type no upload para image/jpeg apenas se for jpeg.
  if (buf[0] === 0xff && buf[1] === 0xd8) return { buf, type: "image/jpeg" };
  if (buf[0] === 0x89 && buf[1] === 0x50) return { buf, type: "image/png" };
  return { buf, type: "image/jpeg" };
}

(async () => {
  let ok = 0;
  const failed = [];
  const skipped = [];

  for (const book of BOOKS) {
    console.log(`\n== ${book.slug}`);
    let buf = null;
    let source = null;

    if (book.local) {
      buf = await fromLocal(book.local);
      if (buf) source = "local";
    }

    if (!buf && book.isbn) {
      buf = await fromAbe(book.isbn);
      if (buf) source = "abebooks-isbn";
    }

    if (!buf) {
      buf = await fromGoogleBooks(book.isbn, book.title);
      if (buf) source = "google-books";
    }

    if (!buf && book.url) {
      buf = await fromStoreOg(book.url);
      if (buf) source = "store-og";
    }

    if (!buf) {
      buf = await fromAbeSearch(book.title);
      if (buf) source = "abebooks-search";
    }

    if (!buf) {
      failed.push(book.slug);
      console.error(`  FALHOU nenhuma fonte`);
      continue;
    }

    try {
      const dir = path.join(OUT_ROOT, book.slug);
      fs.mkdirSync(dir, { recursive: true });
      const localPath = path.join(dir, "cover.jpg");
      fs.writeFileSync(localPath, buf);
      const { type } = toJpeg(buf);
      // object path sempre .jpg (compat com seed/app)
      await upload("covers", `livros/${book.slug}/cover.jpg`, buf);
      console.log(
        `  OK ${(buf.length / 1024).toFixed(0)} KB via ${source} (${type})`
      );
      ok++;
    } catch (e) {
      failed.push(book.slug);
      console.error(`  UPLOAD ERRO: ${e.message}`);
    }
  }

  console.log(`\nResultado: ${ok}/${BOOKS.length}`);
  if (failed.length) console.log("falharam: " + failed.join(", "));
  if (skipped.length) console.log("ja existiam: " + skipped.join(", "));
})();
