# Cinebooktunnel

Plataforma de **streaming** e **biblioteca digital** (filmes, séries e livros) para Angola e mercados lusófonos. Built with Next.js 16 (App Router), Supabase e Tailwind CSS 4.

**Site:** https://cinebooktunnel.com

## Stack

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 16.5 (App Router, React 19) |
| Base de dados / Auth | Supabase (PostgreSQL + RLS) |
| Estilos | Tailwind CSS 4 |
| Validação | Zod |
| i18n | Português (pt), Inglês (en), Espanhol (es) e Francês (fr) — rotas `/pt/*`, `/en/*`, `/es/*`, `/fr/*` |
| Media | YouTube embed, PDF (`react-pdf`), EPUB (`epubjs`) |

## Funcionalidades

- **Streaming** — filmes e séries com detalhe, episódios, progresso de visualização e histórico
- **Livros** — catálogo, leitura PDF/EPUB e progresso de leitura
- **Premium** — planos em **Kz** e **USD**, checkout com comprovativo de pagamento (transferência / Multicaixa) e aprovação manual
- **Utilizadores** — registo, login, perfil, favoritos, histórico
- **Admin único** — catálogo (filmes, séries, livros, autores, géneros), utilizadores, subscrições e pagamentos
- **Pesquisa** — filmes, séries, livros e autores com escaping seguro de `ilike`

## Requisitos

- Node.js 20+
- Projeto Supabase (gratuito)

## Setup

```bash
# 1. Instalar dependências
npm install

# 2. Variáveis de ambiente
copy .env.example .env.local   # Windows
# ou: cp .env.example .env.local

# Preencher no Supabase Dashboard → Project Settings → API:
# NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
# NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
# SUPABASE_SERVICE_ROLE_KEY=eyJ...   # server-only (admin)

# 3. Schema da base de dados
# Supabase Dashboard → SQL Editor → colar conteúdo de supabase/schema.sql → Run

# 4. Seed de conteúdo (após schema)
# Preencher supabase/seed.sql com dados REAIS (planos, catálogo, contactos)
# SQL Editor → colar seed.sql → Run

# 5. Dados de pagamento na app
# Editar src/lib/company.ts (IBAN/Multicaixa, email, telefone — valores reais)

# 6. Conta admin (após o primeiro registo na app)
# SQL Editor:
# update profiles set role = 'admin'
# where id = (select id from auth.users order by created_at limit 1);

# 7. Desenvolvimento
npm run dev
# abrir http://localhost:3000/pt
```

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Servir build de produção |
| `npm run lint` | ESLint |
| `npm test` | Testes unitários (Node test runner) |

## Estrutura

```
faria-film/
├── supabase/schema.sql      # Schema + RLS + triggers
├── supabase/seed.sql        # Seed com placeholders (preencher dados reais)
├── src/
│   ├── app/[locale]/        # Rotas (pt/en/es/fr): filmes, series, livros, premium, admin...
│   ├── components/          # UI partilhada (media, ui, layout)
│   ├── i18n/                # Locale, paths, dicionários
│   ├── lib/                 # Queries, actions, format, company, supabase clients
│   ├── messages/            # pt.json / en.json / es.json / fr.json
│   └── types/               # Tipos partilhados
└── tests/                   # Testes unitários puros
```

## Segurança

- **RLS** em todas as tabelas públicas do Supabase
- `service_role` apenas em server actions/admin (nunca no browser)
- Utilizador **não** pode promover-se a admin (`prevent_role_escalation`)
- Pesquisa sanitizada com `escapeLikeValue` (evita quebra/abuso de `ilike`)
- Headers de segurança em `next.config.ts` (HSTS, X-Frame-Options, nosniff, etc.)
- Rotas `/admin/*` com `Cache-Control: no-store`

## Deploy (Vercel)

1. Importar repositório em [vercel.com](https://vercel.com/new)
2. Adicionar env vars do `.env.example`
3. Deploy — sem passos extra (Next.js auto-detectado)

## Licença

Projeto privado — Cinebooktunnel.
