// Ronda de entrega: paywall total + migração de capas ytimg para o bucket covers.
// 1) movies/books access "free" -> "premium" (obrigatório ter plano)
// 2) capas i.ytimg.com dos filmes -> covers/filmes/<slug>/poster.jpg (+ BD)
// Correr: node scripts/entrega-remota.js
const fs = require("fs");
const path = require("path");

const env = {};
for (const line of fs.readFileSync(path.join(__dirname, "..", ".env.local"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) env[m[1]] = m[2];
}
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY em falta no .env.local");
  process.exit(1);
}

const headers = { apikey: key, Authorization: `Bearer ${key}` };
const STORAGE_HEADERS = {
  ...headers,
  "Content-Type": "image/jpeg",
  "x-upsert": "true",
};
const LOCAL_ROOT = path.join(__dirname, "..", "supabase", "storage", "covers");

async function rest(method, p, body) {
  const res = await fetch(`${url}/rest/v1/${p}`, {
    method,
    headers: { ...headers, "Content-Type": "application/json", Prefer: "return=representation" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${p} -> ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

async function main() {
  // 1. Paywall total
  for (const table of ["movies", "books"]) {
    const rows = await rest("PATCH", `${table}?access=eq.free`, { access: "premium" });
    console.log(`${table}: ${rows.length} linha(s) free -> premium`);
  }

  // 2. Capas ytimg -> bucket covers
  const movies = await rest(
    "GET",
    "movies?select=slug,poster_path,youtube_url&status=eq.published&order=slug",
  );
  const ytimg = movies.filter((m) => /^https:\/\/i\.ytimg\.com\//.test(m.poster_path ?? ""));
  console.log(`filmes com capa ytimg: ${ytimg.length}`);

  for (const movie of ytimg) {
    const idMatch = (movie.youtube_url ?? "").match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
    if (!idMatch) {
      console.log(`  ! ${movie.slug}: sem id YouTube em youtube_url — manter`);
      continue;
    }
    const id = idMatch[1];
    const candidates = [
      `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
      `https://i.ytimg.com/vi/${id}/sddefault.jpg`,
      `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    ];
    let buf = null;
    let used = null;
    for (const src of candidates) {
      const res = await fetch(src);
      if (res.ok) {
        const ab = await res.arrayBuffer();
        if (ab.byteLength > 5000) {
          buf = Buffer.from(ab);
          used = src;
          break;
        }
      }
    }
    if (!buf) {
      console.log(`  ! ${movie.slug}: nenhuma thumb descarregada`);
      continue;
    }

    const objectPath = `filmes/${movie.slug}/poster.jpg`;
    const put = await fetch(`${url}/storage/v1/object/covers/${objectPath}`, {
      method: "POST",
      headers: STORAGE_HEADERS,
      body: buf,
    });
    if (!put.ok) throw new Error(`upload ${objectPath} -> ${put.status} ${await put.text()}`);

    const localDir = path.join(LOCAL_ROOT, "filmes", movie.slug);
    fs.mkdirSync(localDir, { recursive: true });
    fs.writeFileSync(path.join(localDir, "poster.jpg"), buf);

    await rest("PATCH", `movies?slug=eq.${encodeURIComponent(movie.slug)}`, {
      poster_path: objectPath,
    });
    console.log(
      `  ok ${movie.slug}: ${(buf.length / 1024).toFixed(0)} KB de ${used} -> ${objectPath}`,
    );
  }

  // Verificação final
  const check = await rest("GET", "movies?select=access,poster_path");
  const accessCounts = {};
  let ytLeft = 0;
  for (const row of check) {
    accessCounts[row.access] = (accessCounts[row.access] ?? 0) + 1;
    if (/^https:\/\/i\.ytimg\.com\//.test(row.poster_path ?? "")) ytLeft++;
  }
  const books = await rest("GET", "books?select=access");
  const bookCounts = {};
  for (const row of books) bookCounts[row.access] = (bookCounts[row.access] ?? 0) + 1;
  console.log(`verificação: filmes ${JSON.stringify(accessCounts)}, livros ${JSON.stringify(bookCounts)}, capas ytimg restantes ${ytLeft}`);
}

main().catch((e) => {
  console.error("ERRO:", e.message);
  process.exit(1);
});
