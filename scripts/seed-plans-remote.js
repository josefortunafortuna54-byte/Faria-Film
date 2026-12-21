const fs = require("fs");
const path = require("path");

const env = {};
for (const line of fs.readFileSync(path.join(__dirname, "..", ".env.local"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) env[m[1]] = m[2];
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;

const plans = [
  { name: "Vez única", description: "Acesso total por 24 horas — para quem vai ver uma só vez.", price: 1500.0, currency: "AOA", duration_days: 1, features: ["Acesso total a filmes e livros por 24 horas", "Sem compromisso — paga só o que usa"], is_active: true, is_most_popular: false, sort_order: 0 },
  { name: "Mensal", description: "Acesso premium durante 30 dias.", price: 5000.0, currency: "AOA", duration_days: 30, features: ["Catálogo completo de filmes e livros", "Leitura sem limites", "Sem interrupções"], is_active: true, is_most_popular: false, sort_order: 1 },
  { name: "Trimestral", description: "Acesso premium durante 90 dias. Poupa mais.", price: 12000.0, currency: "AOA", duration_days: 90, features: ["Catálogo completo de filmes e livros", "Leitura sem limites", "Melhor preço por mês"], is_active: true, is_most_popular: true, sort_order: 2 },
  { name: "Mensal (USD)", description: "Acesso premium durante 30 dias.", price: 5.0, currency: "USD", duration_days: 30, features: ["Catálogo completo de filmes e livros", "Leitura sem limites", "Sem interrupções"], is_active: true, is_most_popular: false, sort_order: 3 },
];

async function main() {
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };

  const res = await fetch(`${url}/rest/v1/plans?select=name,currency`, { headers });
  if (!res.ok) throw new Error(`select failed: ${res.status} ${await res.text()}`);
  const existing = await res.json();
  const have = new Set(existing.map((p) => `${p.name}|${p.currency}`));

  const missing = plans.filter((p) => !have.has(`${p.name}|${p.currency}`));
  if (missing.length === 0) {
    console.log("planos já existentes, nada a inserir:", existing);
    return;
  }

  const ins = await fetch(`${url}/rest/v1/plans`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify(missing),
  });
  if (!ins.ok) throw new Error(`insert failed: ${ins.status} ${await ins.text()}`);
  console.log("inseridos:", await ins.json());
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
