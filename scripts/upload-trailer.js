// Sobe um trailer (MP4) para o bucket público "trailers" e imprime a URL pública.
// Uso: node scripts/upload-trailer.js "caminho/ficheiro.mp4" [objectPath]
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

const TYPES = { ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime" };

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

async function api(method, p, body, headers = {}) {
  const res = await fetch(URL_BASE + p, {
    method,
    headers: { Authorization: `Bearer ${KEY}`, apikey: KEY, ...headers },
    body,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${p} -> ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

async function ensureBucket() {
  const existing = await api("GET", "/storage/v1/bucket");
  const found = existing.find((b) => b.id === "trailers");
  if (found) {
    if (!found.public) {
      await api("PATCH", "/storage/v1/bucket/trailers", JSON.stringify({ public: true }), {
        "Content-Type": "application/json",
      });
      console.log("bucket trailers atualizado para público");
    } else {
      console.log("bucket já existe: trailers (público)");
    }
    return;
  }
  await api(
    "POST",
    "/storage/v1/bucket",
    JSON.stringify({ id: "trailers", name: "trailers", public: true }),
    { "Content-Type": "application/json" },
  );
  console.log("bucket criado: trailers (público)");
}

async function upload(abs, objectPath) {
  const ext = path.extname(abs).toLowerCase();
  const buf = fs.readFileSync(abs);
  const res = await fetch(`${URL_BASE}/storage/v1/object/trailers/${objectPath}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KEY}`,
      apikey: KEY,
      "Content-Type": TYPES[ext] || "application/octet-stream",
      "x-upsert": "true",
    },
    body: buf,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${objectPath} -> ${res.status} ${text}`);
  console.log(`ok  trailers/${objectPath}  (${(buf.length / 1024 / 1024).toFixed(2)} MB)`);
}

(async () => {
  const source = process.argv[2] || path.join("FilmesConteudo", "Videos", "trailer", "Um dia de fé.mp4");
  const abs = path.resolve(process.cwd(), source);
  if (!fs.existsSync(abs)) {
    console.error(`Ficheiro não encontrado: ${abs}`);
    process.exit(1);
  }
  const base = path.basename(abs, path.extname(abs));
  const objectPath = process.argv[3] || `${slugify(base)}${path.extname(abs).toLowerCase()}`;

  await ensureBucket();
  await upload(abs, objectPath);
  console.log(`\nURL pública: ${URL_BASE}/storage/v1/object/public/trailers/${objectPath}`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
