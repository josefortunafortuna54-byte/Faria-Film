// Insere géneros em falta na BD remota (idempotente — só insere os que não existem).
// Uso: node scripts/add-genres.js
const fs = require("fs");
const path = require("path");

function env(key) {
  const value = process.env[key];
  if (value) return value;
  const file = path.join(__dirname, "..", ".env.local");
  if (!fs.existsSync(file)) return null;
  const match = fs.readFileSync(file, "utf8").match(new RegExp(`^${key}=(.*)$`, "m"));
  return match ? match[1].trim() : null;
}

const URL_BASE = env("NEXT_PUBLIC_SUPABASE_URL") || env("SUPABASE_URL");
const KEY = env("SUPABASE_SERVICE_ROLE_KEY") || env("SUPABASE_SECRET_KEY");
if (!URL_BASE || !KEY) {
  console.error("Define NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (ou SUPABASE_URL/SUPABASE_SECRET_KEY).");
  process.exit(1);
}

const GENRES = [{ name: "Teatro", slug: "teatro" }];

const headers = {
  Authorization: `Bearer ${KEY}`,
  apikey: KEY,
  "Content-Type": "application/json",
};

(async () => {
  const res = await fetch(`${URL_BASE}/rest/v1/genres?select=slug`, { headers });
  if (!res.ok) throw new Error(`list -> ${res.status}: ${await res.text()}`);
  const existing = new Set((await res.json()).map((row) => row.slug));

  let added = 0;
  for (const genre of GENRES) {
    if (existing.has(genre.slug)) {
      console.log(`ok ${genre.slug} já existe`);
      continue;
    }
    const post = await fetch(`${URL_BASE}/rest/v1/genres`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=representation" },
      body: JSON.stringify([genre]),
    });
    if (!post.ok) throw new Error(`insert ${genre.slug} -> ${post.status}: ${await post.text()}`);
    console.log(`criado ${genre.slug} (${genre.name})`);
    added++;
  }
  console.log(`\n${added}/${GENRES.length} géneros novos inseridos`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
