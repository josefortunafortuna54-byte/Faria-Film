# SEO — cinebooktunnel.com (Cinebooktunnel) — plano detalhado

> Sessão retomada 2026-12-27. **F1, F2, F4, F5, F6, F7 e F8 concluídos**
> (ver §2 e §4). 2.ª ronda: F4 (JSON-LD) + F5 (titles/h1/texto; `alt=""`
> decidido manter — decorativos) commitados em `1bdb794` e push.
> **Só falta F3 (Google Search Console — utilizador) + validação no vivo
> pós-deploy.**

## 0. Contexto

- **Site:** https://cinebooktunnel.com/pt — plataforma de streaming + biblioteca
  digital (filmes/séries/livros) da Angola Mbanza Filmes, público Angola/lusófono.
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
- ✅ `<title>` SSR: "Cinebooktunnel — Filmes, Séries e Livros"; `meta description` OK.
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

### F3 — Google Search Console — ✅ FEITO 2026-12-27
- Propriedade `https://cinebooktunnel.com/` (prefixo de URL) criada e
  **validada** por Tag de HTML (token em
  `verification.google` no `src/app/[locale]/layout.tsx`).
- Tag confirmada ao vivo em `https://cinebooktunnel.com/pt` e validação
  concluída na GSC (conta Luar Studio Angola).
- `sitemap.xml` submetido na GSC: estado **Sucesso**, 124 páginas
  descobertas (27/12/2026).
- Nota: existe também `sc-domain:cinebooktunnel.com` (domínio) por validar
  via DNS — opcional; a propriedade prefixo já cobre o site.
- (Feito via Playwright + Chrome com depuração CDP; conta do utilizador.)

### F4 — Structured data (JSON-LD) — ✅ FEITO 2026-12-27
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

#### F4 — execução e validação (2026-12-27)
- `src/lib/jsonld.ts` (builders: `breadcrumbJsonLd`, `websiteJsonLd`,
  `movieJsonLd`, `tvSeriesJsonLd`, `bookJsonLd`, `isoDuration`) +
  `src/components/seo/jsonld.tsx` (render `<script>` com `<` escapado).
- Render: home (`page.tsx` → `WebSite`+SearchAction) e as 3 páginas de
  detalhe (`filmes|series|livros/[slug]` → BreadcrumbList + entidade), com
  nomes do breadcrumb vindos de `dict.nav.home/movies/series/books`.
- **Sem `aggregateRating`** — rating é interno (não é média de reviews);
  decisão documentada no próprio `movieJsonLd`.
- **Séries na BD:** tabela `series` tem **0 linhas** → por isso o sitemap
  não tem URLs de `/series/` (comportamento correto: só published) e não dá
  para validar `TVSeries` com dados reais. Coberto por teste unitário
  `tests/jsonld.test.ts` (7 testes: builders + isoDuration; regista
  `registerHooks` p/ resolver o alias `@/*` — `@types/node` do projeto é v20
  e não expõe `registerHooks`, por isso há um cast tipado).
- Validação local (`npm run start` + Playwright/chromium headless — o
  validador remoto W3C Nu devolve **403**, bloqueado): 6 páginas
  (home, listagens filmes/series/livros, detalhe filme, detalhe livro) →
  todas 200, `<title>`+meta description, canonical único
  `https://cinebooktunnel.com/...`, **5 hreflang**, 1 h1, JSON-LD parseável
  com `@type` esperados (`WebSite`; `BreadcrumbList`+`Movie`;
  `BreadcrumbList`+`Book`) e sem erros de página. JSON-LD de detalhe com
  URLs absolutas, image do Supabase, genre/author/publisher/datePublished.
- `npm run lint` 0 erros · `npm test` **119/119** · `npm run build` OK.

### F5 — Titles/descriptions/h1/texto da home — ✅ FEITO 2026-12-27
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

#### F5 — execução (2026-12-27, 2 rondas)
- Chaves novas `meta.{title,description,moviesTitle,moviesDescription,
  seriesTitle,seriesDescription,booksTitle,booksDescription,searchTitle}`
  em todos os 4 dicionários (pt/en/es/fr) com keywords de mercado.
- Listagens: `filmes` (title+desc), `series` (title+desc), `livros`
  (title+desc), `pesquisa` (title) — todas via `dict.meta.*`.
- Home: h1 de marca (`dict.meta.title`) + h1s do `Hero`/`WelcomeHero` → `h2`
  + secção "Sobre" (h2 + 2 parágrafos do dict `home.about*`).
- **`alt=""` — conclusão: manter.** Todas as 11 ocorrências são decorativas
  (backdrops de hero/detalhe, poster em trailer, thumbs de "ver depois",
  tabelas admin) — texto alternativo repetiria o título já visível ao lado;
  imagens de conteúdo (capa do livro/filme no detalhe) continuam com
  `alt={title}`. Nenhuma alteração de código.

### F6 — OG image 1200×630 — ✅ FEITO (commit 71dc35b)
- Gerar `public/og-cover.png` 1200×630 (fundo escuro do site + logo centralizado)
  — `sharp` está disponível no node_modules (script node rápido).
- Trocar referência em `layout.tsx` openGraph/twitter images
  (width 1200, height 630).
- Executado: `public/og-cover.png` (verificado 1200×630 com sharp) via
  `scripts/generate-og-cover.js`; helper `OG_IMAGE` em `src/lib/seo.ts`
  usado no layout (openGraph+twitter).

### F7 — og:url/og:type/og:locale — ✅ FEITO (commit 71dc35b)
- No layout: `openGraph.type: "website"`, `og:locale` (via helper), e `url`
  **por página** (cuidado: openGraph do layout é substituído se a página definir
  openGraph — ver §1.3; alternativa: só definir `url` na página junto com
  re-incluir images/siteName, ou definir só no layout a home).
- Decisão simples recomendada: layout define type/locale; páginas de detalhe
  ganham `openGraph.url` completo via helper `ogFor(locale, path)`.
- Executado: layout define `type`+`locale`+images (`layout.tsx:52-57`); todas
  as rotas públicas usam `pageOpenGraph(locale, path)` que inclui `url`
  absoluta + siteName + images + locale. (A alternativa `ogFor` do plano virou
  `pageOpenGraph`.)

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
  - Nota: o validador remoto **W3C Nu devolve 403** (bloqueado) → validação
    local feita com Playwright/chromium headless (script temporário):
    título, description, canonical, hreflang, h1 único, JSON-LD parseável
    com `@type` esperados e erros de página. Repetir no vivo pós-deploy.
- Deploy: Vercel (git push) → conferir vivo:
  `curl -s https://cinebooktunnel.com/pt | findstr canonical`
- Depois do deploy: GSC → submeter sitemap → "Solicitar indexação" da home.

## 4. Próximos passos ao retomar (ordem)

1. ~~`F1` (helper seo.ts + alternates nas rotas + 301 host antigo).~~ **FEITO.**
2. ~~`F2` (sitemap hreflang+lastmod).~~ **FEITO.**
3. ~~`F4` (JSON-LD).~~ **FEITO 2026-12-27** (home + 3 detalhes + testes).
   ~~`F5` (h1/titles/texto).~~ **FEITO 2026-12-27** (inclui conclusão do
   `alt=""` → manter).
4. ~~`F6/F7` (OG image + og:url/type/locale).~~ **FEITO** (commit `71dc35b`;
   verificado 2026-12-27: `og-cover.png` = 1200×630, layout com type/locale,
   páginas com `url` via `pageOpenGraph`).
5. ~~`F8` (docs/env).~~ **FEITO 2026-12-27** (README, PEDIDO-CLIENTE,
   CONTINUACAO, `.env.example` → todos em `cinebooktunnel.com`; i18n pt/en/es/fr
   no README). Única referência restante ao domínio antigo é o **308 em
   `next.config.ts`** — é ele que faz `faria-film.vercel.app` deixar de existir
   como site (não remover).
6. lint + test + build (§3). **FEITO 2026-12-27** — `eslint` 0 erros,
   `node --test` **119/119**, `next build` OK, validação browser 6/6 OK.
7. Commit (repo do Faria-Film — verificar `git status` antes; não há regra de
   stream aqui, mas commitar só arquivos do tema SEO) + push → deploy Vercel.
8. Pedir ao usuário: conta Google Search Console (F3) e testar rich results
   (Movie/Book/BreadcrumbList) — usar a URL de detalhe que tiver séries
   quando houver conteúdo na tabela `series`.

## 5. Estado do working tree

- **Faria-Film (2026-12-27, pós F4/F5 — tudo por commitar):**
  - Já commitados (no `71dc35b`): `src/lib/seo.ts`, `src/lib/jsonld.ts`,
    `src/components/seo/jsonld.tsx`, `src/app/sitemap.ts`, `next.config.ts`.
  - Alterados — esta ronda (F4/F5): `filmes/[slug]`, `series/[slug]`,
    `livros/[slug]` (JSON-LD), `series/page.tsx`, `livros/page.tsx`
    (title/description), `SEO-PLANO.md`.
  - Alterados — ronda anterior (F5, mesmo tema): `page.tsx` (home h1/Sobre/
    WebSite JSON-LD), `filmes/page.tsx`, `pesquisa/page.tsx`, `hero.tsx`
    (h1→h2), `src/messages/{pt,en,es,fr}.json` (chaves `meta.*`, `home.about*`).
  - Novo não rastreado: `tests/jsonld.test.ts` (7 testes dos builders).
  - Não tocar: untracked `FATURAS/`, `i.md` (de outra stream).
  - ⚠️ Ainda sem commit: tudo acima é do tema SEO — commitar junto no
    passo 7 de §4.
- **Domínio antigo:** `faria-film.vercel.app` só sobrevive no comentário/value
  do 308 de `next.config.ts` (necessário). Docs, env example e README já não
  o citam.
- **Quan5 (outro repo):** working tree já estava sujo de outras streams —
  não tocado (apenas anexo em `dica.txt`).
