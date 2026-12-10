// Upload de supabase/storage/** para os buckets "covers" (público) e "media" (privado)
const fs = require("fs");
const path = require("path");

const URL_BASE = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY;
if (!URL_BASE || !KEY) {
  console.error("Define SUPABASE_URL e SUPABASE_SECRET_KEY no ambiente.");
  process.exit(1);
}
const ROOT = path.join(__dirname, "..", "supabase", "storage");

const BUCKETS = [
  { id: "covers", public: true },
  { id: "media", public: false },
];

const TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".mp4": "video/mp4",
};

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

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(full);
    else yield full;
  }
}

async function ensureBuckets() {
  const existing = await api("GET", "/storage/v1/bucket");
  const ids = existing.map((b) => b.id);
  for (const b of BUCKETS) {
    if (!ids.includes(b.id)) {
      await api("POST", "/storage/v1/bucket", JSON.stringify({ id: b.id, name: b.id, public: b.public }), { "Content-Type": "application/json" });
      console.log(`bucket criado: ${b.id} (public=${b.public})`);
    } else {
      console.log(`bucket já existe: ${b.id}`);
    }
  }
}

async function uploadFile(abs) {
  const rel = path.relative(ROOT, abs).split(path.sep).join("/"); // covers/... ou media/...
  const bucket = rel.split("/")[0];
  const objectPath = rel.slice(bucket.length + 1);
  const ext = path.extname(abs).toLowerCase();
  const buf = fs.readFileSync(abs);
  const res = await fetch(`${URL_BASE}/storage/v1/object/${bucket}/${objectPath}`, {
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
  if (!res.ok) throw new Error(`${rel} -> ${res.status} ${text}`);
  console.log(`ok  ${rel}  (${(buf.length / 1024).toFixed(0)} KB)`);
}

(async () => {
  await ensureBuckets();
  let ok = 0;
  const errors = [];
  for (const abs of walk(ROOT)) {
    try {
      await uploadFile(abs);
      ok++;
    } catch (e) {
      errors.push(`${abs}: ${e.message}`);
      console.error(`ERRO ${abs}: ${e.message}`);
    }
  }
  console.log(`\n${ok} ficheiros carregados, ${errors.length} erros`);
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
})();
