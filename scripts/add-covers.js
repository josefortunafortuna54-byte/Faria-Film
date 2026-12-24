// Adiciona capas de public/capas-filmes aos filmes correspondentes:
// 1) converte PNG → JPEG (sharp)
// 2) grava no espelho local supabase/storage/covers/<objectPath>
// 3) faz upload (upsert) para o bucket "covers"
// 4) atualiza poster_path/backdrop_path na BD quando indicado
// Uso: node scripts/add-covers.js
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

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

const ROOT = path.join(__dirname, "..");
const SOURCE_DIR = path.join(ROOT, "public", "capas-filmes");
const MIRROR_ROOT = path.join(ROOT, "supabase", "storage");

const COVERS = [
  {
    src: "Um Dai de Fé_ Esperança e Superação.png",
    objectPath: "filmes/um-dia-de-fe/poster.jpg",
    db: { slug: "um-dia-de-fe", column: "poster_path" },
  },
  {
    src: "Um Dia de Fé - (HERO).png",
    objectPath: "filmes/um-dia-de-fe/backdrop.jpg",
    db: { slug: "um-dia-de-fe", column: "backdrop_path" },
  },
  {
    src: "Top dos mais queridos de semba e Campeonato de oração.png",
    objectPath: "filmes/top-mais-queridos-semba-campeonato-oracao/poster.jpg",
  },
  {
    src: "Somos todos crianças para sempre.png",
    objectPath: "filmes/somos-todos-criancas-para-sempre/poster.jpg",
  },
  {
    src: "Romance na sanzala.png",
    objectPath: "filmes/romance-na-sanzala/poster.jpg",
  },
  {
    src: "Geração de Oração A Zungueira Maweza.png",
    objectPath: "filmes/geracao-oracao-a-zungueira-maweza/poster.jpg",
  },
];

async function upload(objectPath, buf) {
  const res = await fetch(`${URL_BASE}/storage/v1/object/covers/${objectPath}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KEY}`,
      apikey: KEY,
      "Content-Type": "image/jpeg",
      "x-upsert": "true",
    },
    body: buf,
  });
  if (!res.ok) throw new Error(`upload ${objectPath} -> ${res.status}: ${await res.text()}`);
}

async function updateDb(slug, column, value) {
  const res = await fetch(`${URL_BASE}/rest/v1/movies?slug=eq.${encodeURIComponent(slug)}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${KEY}`,
      apikey: KEY,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({ [column]: value }),
  });
  if (!res.ok) throw new Error(`db ${slug}.${column} -> ${res.status}: ${await res.text()}`);
  const rows = await res.json();
  if (!rows.length) throw new Error(`filme não encontrado: ${slug}`);
}

(async () => {
  let ok = 0;
  for (const cover of COVERS) {
    const source = path.join(SOURCE_DIR, cover.src);
    if (!fs.existsSync(source)) {
      console.error(`FONTE EM FALTA ${cover.src}`);
      process.exitCode = 1;
      continue;
    }

    const jpeg = await sharp(source).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
    const meta = await sharp(jpeg).metadata();

    const local = path.join(MIRROR_ROOT, "covers", cover.objectPath);
    fs.mkdirSync(path.dirname(local), { recursive: true });
    fs.writeFileSync(local, jpeg);

    await upload(cover.objectPath, jpeg);
    console.log(
      `ok ${cover.objectPath} (${(jpeg.length / 1024).toFixed(0)} KB, ${meta.width}x${meta.height})`,
    );

    if (cover.db) {
      await updateDb(cover.db.slug, cover.db.column, cover.objectPath);
      console.log(`  bd ${cover.db.slug}.${cover.db.column} = ${cover.objectPath}`);
    }
    ok++;
  }
  console.log(`\n${ok}/${COVERS.length} capas processadas`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
