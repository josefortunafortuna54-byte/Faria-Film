# SEO — cinebooktunnel.com (Faria Film) — plano detalhado

> Sessão retomada 2026-12-27. **F1, F2 e F8 concluídos** (ver §2 e §5).
> Próximo: F4 (JSON-LD) + F5 (h1/titles/texto) + F6/F7 (OG).

## 0. Contexto

- **Site:** https://cinebooktunnel.com/pt — plataforma de streaming + biblioteca
  digital (filmes/séries/livros) da Luar Company, público Angola/lusófono.
- **Projeto local:** `C:\Users\Noturno\Desktop\DEV\Faria-Film` (Next.js 16.5 App
  Router, React 19, Tailwind 4, Supabase, deploy Vercel).
- **i18n próprio:** locales `pt,en,es,fr` em `src/i18n/config.ts`; dicionários em
  `src/messages/{pt,en,es,fr}.json`; rotas `/{locale}/...`; `src/proxy.ts`
  redireciona `/` → `/{locale}` (cookie > Accept-Language > `pt`).
- **Objetivo do usuário:** aparecer nos primeiros resultados do Google.
  (Expectativa: não há garantia de 1º lugar; itens abaixo são o que depende
  do projeto — SEO on-page/estrutural.)

## 1. Auditoria feita (estado atual)

### 1.1 HTML ao vivo (`/pt`, fetch 2026-12-27)
- ✅ `<title>` SSR: "Faria Film — Filmes, Séries e Livros"; `meta description` OK.
- ✅ SSR com texto (~2.5k chars), não é SPA vazia; `<html lang>` OK.
- ✅ `og:title/description/site_name/image` + Twitter card (parcial).
- ❌ **0 canonical, 0 hreflang** em toda rota.
- ❌ **0 structured data** (`application/ld+json`).
- ❌ **0 Google Search Console** (nenhuma verificação), 0 analytics.
- ⚠️ `og:url`, `og:type`, `og:locale` ausentes; `twitter:site` ausente.
- ⚠️ h1 da home = título do filme em destaque (dinâmico, não é marca/keyword);
  existe2º h1 de fallback em `WelcomeHero` (só um renderiza por vez).
- ⚠️ 8/40 `<img>` com `alt=""`.
- ⚠️ og:image = `/logo.png` (1766×418 — errado, ideal 1200×630).
- **Dois domínios no ar:** `cinebooktunnel.com` (novo) e
  `faria-film.vercel.app` (antigo) → risco de conteúdo duplicado.

### 1.2 Infra de indexação (já existe e está boa)
- ✅ `https://cinebooktunnel.com/robots.txt` gerado por `src/app/robots.ts`
  (allow /, disallow api+admin+perfil+historico+favoritos+entrar+registar+checkout).
- ✅ `https://cinebooktunnel.com/sitemap.xml` gerado por `src/app/sitemap.ts`
  (~160 URLs: 4 idiomas × estáticos + slugs published do Supabase) — **mas sem
  `lastmod` e sem `xhtml:link` hreflang**.
- ✅ `next.config.ts` tem headers de segurança (HSTS etc.); sem redirects.

### 1.3 Onde vive o metadata (mapa de arquivos)
- Base: `src/app/[locale]/layout.tsx` → `generateMetadata()` (linhas 32-60):
  `metadataBase = siteBaseUrl()`, title default/template, description, icons,
  openGraph (siteName+images), twitter (card+images).
- ~35 páginas exportam `generateMetadata()` próprio; **nenhuma usa
  `alternates`/canonical/hreflang** (grep 0 em `src/`).
- Home `src/app/[locale]/page.tsx` **não** tem `generateMetadata` (herda base).
- Helpers: `src/lib/site.ts` (`siteBaseUrl()` lê `NEXT_PUBLIC_SITE_URL` →
  `VERCEL_URL` → localhost), `src/i18n/paths.ts` (`localePath(locale, path)`).
- **Comportamento Next (verificado no fonte):** `mergeMetadata` em
  `node_modules/next/dist/lib/metadata/metadata-resolution-primitives.js:129`
  — chave `alternates`/`openGraph` do filho **substitui** a do layout inteira
  (não merge profundo por campo). ⇒ se uma página definir `openGraph`, tem que
  re-incluir `images/siteName` ou evitar definir openGraph parcial.
  `resolveAlternates` resolve contra `metadataBase` e `pathname`.

### 1.4 Env/deploy
- Vercel; `.env.local` só tem Supabase (+ service role, admin gate, OIDC).
  `NEXT_PUBLIC_SITE_URL` **não está no .env.local local** (está setado no
  projeto Vercel — o vivo responde com cinebooktunnel.com no og:image).
  `.env.example` tem `NEXT_PUBLIC_SITE_URL=` vazio.
- Docs desatualizados: `PEDIDO-CLIENTE.md`/`README.md` ainda citam
  `faria-film.vercel.app` e i18n "pt/en" (hoje pt/en/es/fr).

## 2. Plano aprovado pelo usuário ("Sim, tudo do plano")

Ordem por impacto; cada item: o que, onde, como validar.

### F1 — Canonical + hreflang (maior impacto: duplicidade entre domínios) — ✅ FEITO 2026-12-27
1. Criar helper `src/lib/seo.ts`:
   - `localizedAlternates(locale, path)` → `{ canonical, languages }` com
     `languages` = 4 locales + `x-default` (pt), usando `localePath()`;
     caminhos relativos (o Next resolve contra `metadataBase`).
   - `absoluteUrl(path)` p/ JSON-LD (usa `siteBaseUrl()`).
   - `ogLocale(locale)` → `pt_PT|en_US|es_ES|fr_FR` (mapear; decidir pt_PT).
2. Aplicar `alternates` no `generateMetadata` de **todas as rotas públicas
   indexáveis** (canonical self-referencing + hreflang cruzado):
   - Home: adicionar `generateMetadata` em `src/app/[locale]/page.tsx`
     (path `/`).
   - Listagens: `filmes/page.tsx` (`/filmes`), `series/page.tsx`, `livros/page.tsx`,
     `pesquisa/page.tsx` (canonical sem query params), `premium/page.tsx`,
     `contacto`, `termos`, `privacidade`, `submeter`, `autores/[slug]`.
   - Detalhe: `filmes/[slug]`, `series/[slug]`, `livros/[slug]`,
     `livros/[slug]/ler` (path com slug).
   - **Não** tocar em: admin/*, entrar, registar, perfil, favoritos, historico,
     premium/checkout (disallow no robots).
   - ⚠️ Como `alternates` do layout é substituído pelo da página, definir na
     página = canônico por página; páginas sem `alternates` ficam sem canonical
     (ok p/ noindexadas).
3. **301 do domínio antigo:** `next.config.ts` → `redirects()` com `has:
   [{ type: "host", value: "faria-film.vercel.app" }]` →
   `https://cinebooktunnel.com/:path*`, `permanent: true`.
   (Alternativa se não bastar: DNS/Vercel redirect — verificar depois.)

#### F1 — execução e validação (2026-12-27)
- Criado `src/lib/seo.ts`: `localizedAlternates(locale, path)` (canonical +
  `languages` pt/en/es/fr + `x-default`=pt, caminhos relativos), `absoluteUrl()`
  (p/ JSON-LD do F4), `ogLocale()` (`pt_PT|en_US|es_ES|fr_FR`, p/ F7).
- `alternates` aplicado em 15 rotas: home (`/`), `filmes`, `series`, `livros`,
  `pesquisa` (canonical sem query), `premium`, `contacto`, `termos`,
  `privacidade`, `submeter`, `autores/[slug]`, `filmes/[slug]`,
  `series/[slug]`, `livros/[slug]`, `livros/[slug]/ler`.
  Não tocados: admin/*, entrar, registar, perfil, favoritos, historico,
  premium/checkout (disallow no robots).
- `next.config.ts` → `redirects()` com `has: [{type:"host", value:
  "faria-film.vercel.app"}]` → `https://cinebooktunnel.com/:path*`,
  `permanent: true` (**308**).
- Validação local (`next start`): HTML de `/pt`, `/pt/filmes`,
  `/pt/pesquisa`, `/pt/filmes/a-virgem-princesa-africana` → 1 canonical +
  5 hreflang (4 + x-default); com `NEXT_PUBLIC_SITE_URL` setado resolvem
  para `https://cinebooktunnel.com/...`; `Host: faria-film.vercel.app` em
  `/`, `/pt`, `/pt/filmes/<slug>` → **308** para o domínio novo.
  ⚠️ Sem `NEXT_PUBLIC_SITE_URL` o local emite canonical
  `http://localhost:3000` (mesmo comportamento do `metadataBase`; em produção
  a env var está setada no Vercel).
- `npm run lint` 0 erros · `npm test` 104/104 · `npm run build` OK.
- **Deploy pendente** (não commitado — árvore tinha alterações de outra stream).

### F2 — Sitemap com hreflang + lastmod — ✅ FEITO 2026-12-27
- `src/app/sitemap.ts`: por entrada, adicionar
  `alternates: { languages: { pt, en, es, fr, x-default } }` (mesmo path nos 4
  idiomas) e `lastModified`:
  - conteúdo: selecionar `updated_at` em `publishedContent()` (`.select("slug,
    updated_at")`) → `lastModified`;
  - estáticos: sem `lastmod` (decidido: omitir — não há data fiável).
- Helper novo `localizedLanguages(path)` em `src/lib/seo.ts` (hreflang em URLs
  absolutas, p/ sitemap e JSON-LD do F4).
- Validação local: `/sitemap.xml` = 124 URLs (4 × 9 estáticas + 4 × 22
  conteúdo); cada `<url>` com 5 `<xhtml:link rel="alternate">` (pt/en/es/fr +
  x-default) e `<lastmod>` nas de conteúdo
  (ex.: `a-virgem-princesa-africana` → `2026-12-24T13:47:42.652Z`).
  `npm run lint` 0 erros · `npm test` 104/104 · `npm run build` OK.

### F3 — Google Search Console (precisa do usuário)
- Criar propriedade no https://search.google.com/search-console (domínio
  `cinebooktunnel.com` → verificação por DNS **ou** tag HTML).
- Depois: adicionar `verification: { google: "TOKEN" }` em
  `layout.tsx` **ou** o meta tag; e submeter `sitemap.xml` na GSC.
- (Ação do usuário — não dá para eu criar a conta.)

### F4 — Structured data (JSON-LD)
- Helper novo (ex.: `src/lib/jsonld.ts`) p/ montar objetos + `<script
  type="application/ld+json">` nas páginas:
  - **Home:** `WebSite` + `PotentialAction: SearchAction`
    (target `/{locale}/pesquisa?q={search_term_string}`).
  - **filmes/[slug]:** `Movie` (name, description/synopsis, image=poster
    absoluto, url, dateCreated=release_year, duration=PT…M, genre, se
    rating>0 → `aggregateRating` só se for média real de reviews — **verificar
    origem do `rating` antes** (se for interno, não marcar).
  - **livros/[slug]:** `Book` (name, author `authors.name`, isbn?, numberOfPages
    `pages`, publisher, datePublished `published_at`, image cover).
  - **series/[slug]:** `TVSeries`.
  - **BreadcrumbList** nas páginas de detalhe (Home > Filmes > Título).
- URLs absolutas via `absoluteUrl()`; usar `siteBaseUrl()`.

### F5 — Titles/descriptions/h1/texto da home
- **h1 único de marca:** em `src/components/media/hero.tsx:176` trocar `h1`→`h2`
  (estilos mantidos) e em `WelcomeHero` (`page.tsx:469`) idem; adicionar um `h1`
  visível de marca/keyword na home (ex.: título do dict `meta.title` ou tagline
  + "Angola"). Decidir o texto exato com o usuário se necessário.
- **meta.title/description** em `src/messages/{pt,en,es,fr}.json` → incluir
  keywords de mercado (ex.: "filmes online", "Angola", "streaming", "biblioteca
  digital") respeitando ~60/155 chars, um por idioma.
- **Texto indexável:** home tem ~2.5k chars finos — adicionar bloco de texto
  (ex.: secção "Sobre" com h2 + parágrafo keyword-rich) vindo do dict.
- Melhorar titles de listagens (`filmes`, `series`, `livros`, `pesquisa` hoje =
  só a palavra do nav) com sufixo/descrição próprios.
- Revisar `alt=""` das 8 imagens.

### F6 — OG image 1200×630
- Gerar `public/og-cover.png` 1200×630 (fundo escuro do site + logo centralizado)
  — `sharp` está disponível no node_modules (script node rápido).
- Trocar referência em `layout.tsx` openGraph/twitter images
  (width 1200, height 630).

### F7 — og:url/og:type/og:locale
- No layout: `openGraph.type: "website"`, `og:locale` (via helper), e `url`
  **por página** (cuidado: openGraph do layout é substituído se a página definir
  openGraph — ver §1.3; alternativa: só definir `url` na página junto com
  re-incluir images/siteName, ou definir só no layout a home).
- Decisão simples recomendada: layout define type/locale; páginas de detalhe
  ganham `openGraph.url` completo via helper `ogFor(locale, path)`.

### F8 — Docs/env
- Atualizar `PEDIDO-CLIENTE.md`, `README.md` (domínio → cinebooktunnel.com,
  i18n pt/en/es/fr), `.env.example` com
  `NEXT_PUBLIC_SITE_URL=https://cinebooktunnel.com`.

## 3. Verificação (obrigatória antes de commitar/deploy)

```powershell
cd C:\Users\Noturno\Desktop\DEV\Faria-Film
npm run lint
npm test
npm run build
```
- Conferir no HTML gerado (`view-source` ou fetch local): canonical único,
  hreflang nos 4+x-default, JSON-LD válido (testar em
  https://search.google.com/test/rich-results depois do deploy).
- Deploy: Vercel (git push) → conferir vivo:
  `curl -s https://cinebooktunnel.com/pt | findstr canonical`
- Depois do deploy: GSC → submeter sitemap → "Solicitar indexação" da home.

## 4. Próximos passos ao retomar (ordem)

1. ~~`F1` (helper seo.ts + alternates nas rotas + 301 host antigo).~~ **FEITO.**
2. ~~`F2` (sitemap hreflang+lastmod).~~ **FEITO.**
3. `F4` (JSON-LD) e `F5` (h1/titles/texto) e `F6/F7` (OG image + og tags).
4. ~~`F8` (docs/env).~~ **FEITO 2026-12-27** (README, PEDIDO-CLIENTE,
   CONTINUACAO, `.env.example` → todos em `cinebooktunnel.com`; i18n pt/en/es/fr
   no README). Única referência restante ao domínio antigo é o **308 em
   `next.config.ts`** — é ele que faz `faria-film.vercel.app` deixar de existir
   como site (não remover).
5. lint + test + build (§3).
6. Commit (repo do Faria-Film — verificar `git status` antes; não há regra de
   stream aqui, mas commitar só arquivos do tema SEO) + push → deploy Vercel.
7. Pedir ao usuário: conta Google Search Console (F3) e testar rich results.

## 5. Estado do working tree

- **Faria-Film:** F1 + F2 aplicados (`src/lib/seo.ts` novo, 15 páginas,
  `next.config.ts`, `src/app/sitemap.ts`) + F8 (docs/env). Continuam por
  commitar alterações pré-existentes de outra stream (`package.json`,
  `layout.tsx`, `hero.tsx`, trailers/players, `src/messages/*`) + untracked
  `FATURAS/`, `i.md`, `SEO-PLANO.md`.
- **Domínio antigo:** `faria-film.vercel.app` só sobrevive no comentário/value
  do 308 de `next.config.ts` (necessário). Docs, env example e README já não
  o citam.
- **Quan5 (outro repo):** working tree já estava sujo de outras streams —
  não tocado (apenas anexo em `dica.txt`).
