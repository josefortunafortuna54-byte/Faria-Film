# Continuação — Cinebooktunnel (estado)

> Exportado de: sessão opencode `ses_da2603f81ffew0O68EtLOqUA5Q` + trabalho posterior sobre capas + 16 mensagens 10/12/2026.
> Data: 2026-12-10 · **Actualizado: 2026-12-27** (6.ª ronda: rebranding Cinebook, capa do trailer, extract WhatsApp, questionário de conteúdo TERMINADO + commit/push)
> Directório: `C:\Users\Noturno\Desktop\DEV\Faria-Film` → `C:\Users\Fortuna\Desktop\Nova pasta\Faria Film\faria-film`

## Objetivo geral

Aplicar ao site Cinebooktunnel tudo o que foi pedido na conversa WhatsApp com **Fidel Vado** — filmes, livros, contactos e capas — organizado e **sem faltas nem repetições**. DOCX→PDF ficou **excluído a pedido do utilizador**.

## Estado actual (verificado)

### Concluído

- **Supabase remoto** (`cgpbmuxklmggcxjkdsru`): schema + seed aplicados; 8 filmes, **13 livros**, 3 autores, **14 géneros** (Teatro acrescentado 25/12; Terror mantido na BD mas escondido do site), 0 duplicados.
- **Buckets**: `covers` (público), `media` (privado), `proofs` (privado).
- **Storage livros**: 16/16 ficheiros originais + **PDF Polyglots** (13 MB) em `media/livros/polyglots-bible-study-book-of-mark/livro.pdf`.
- **Contactos**: `src/lib/company.ts` — `filmesamc@gmail.com`, `+244 973 984 035`, PayPal `africandreaminvestments@gmail.com`.
- **Página de contacto** actualizada (tel:/mailto:) + chaves i18n pt/en.
- **Capas de filmes**: `a-virgem-princesa-africana` — **poster e backdrop = cartaz real** (`imagens/003_image.jpg`, 1066×1600), carregados a **21/12/2026** (local + remoto, GET 200 / 391 026 B). **Correcção 21/12**: o fix de 18/12 tinha carregado por engano `001_image.jpg` (captura de WhatsApp) como poster e `002_image.jpg` (**comprovativo Multicaixa**) como backdrop — o comprovativo aparecia no hero; `002_image.jpg` foi apagado do arquivo. Restantes filmes usam thumbs YouTube no seed (todos verificados 21/12 — nenhum comprovativo/screenshot). Poster “novo” de 17/12 continua fora do chat.
- **Capas de livros — 12/13 carregadas** (`fixing-women` continua sem):

| slug | resolução | origem |
|------|-----------|--------|
| god-against-mankind-against-machine | 850×1360 | local/conversa |
| threesome-god-husband-and-wife | 1800×2701 | local (`E-book.jpg.jpeg` = mesma capa) |
| the-ultimate-shortcut-to-heaven | 955×1500 | store og:image Amazon |
| wedding-day-of-the-most-romantic-man | 626×1000 | AbeBooks ISBN + upscale 2× |
| last-virgin-of-the-world | 850×1360 | local/conversa |
| marry-virgin-in-your-twenties | 1080×1200 | AbeBooks ISBN 9789371398244 |
| osanda-a-princesa-bantu-africana | 1080×1200 | AbeBooks ISBN 9789370185098 |
| learn-abc-countries-and-bible-sentences | 938×1500 | AbeBooks ISBN 9789357410076 |
| lets-have-a-baby-children-special | 2550×3300 | extraída do PDF da conversa |
| jesus-manual-of-life-family-unite | 1080×1200 | AbeBooks ISBN 9789370187375 |
| **polyglots-bible-study-book-of-mark** | 126 KB (~1500 SL) | Amazon `I/71Vr7QUHFNL` — **upload feito** |
| **40-days-nights-prayer-fast-full-moon** | **1217×1500** (115 KB) | AbeBooks `pictures.abebooks.com/isbn/9789371391429-us._SL1500_.jpg` — **upload feito 18/12** |

### Livros novos (10/12/2026 — 16 msgs WhatsApp)

| # | slug | ficheiro | capa | autor | BD |
|---|------|----------|------|-------|-----|
| 12 | `polyglots-bible-study-book-mark` → `polyglots-bible-study-book-of-mark` | PDF 13 MB ✓ local + bucket `media` | ✓ bucket `covers` | A.D.I. Books | ✓ 201 |
| 13 | `40-days-nights-prayer-fast-full-moon` | DOCX 710 kB ✓ local + bucket `media` (`livro-original.docx`) | ✓ **1217×1500** (AbeBooks) | Faria F. Valdemir | ✓ 201 |

- Fonte: `FilmesConteudo/chat.md` / `chat.txt` (export oficial) + `whatsapp/01_novas-16-mensagens.md` + extract Playwright.
- URLs públicas capas novas: GET 200.
- `seed.sql` actualizado com os 2 INSERTs + genres religioso + cover_path idempotente.

### Verificações

- `npm test` 97/97 ✓ · `npm run lint` 0 erros ✓ · `npm run build` 129 rotas, 0 avisos ✓ (16/12/2026).

### Trabalho 16/12/2026 (Stripe + polimento)

- **Migrações aplicadas ao remoto**: `stripe` e `search-indexes` (pg_trgm) — `supabase migration up --linked`; ficheiro avulso `search-indexes.sql` removido (passou a `supabase/migrations/20261216180000_search_indexes.sql`).
- **`ADMIN_ACCESS_PASSWORD`**: reforçada (48 hex) em `.env.local` — **definir o mesmo valor no Vercel**.
- **Polimento SEO/erros**: `src/app/not-found.tsx` (404 i18n via root-params), `src/app/[locale]/error.tsx` (boundary com retry), `src/app/robots.ts`, `src/app/sitemap.ts` (estáticos + slugs publicados), `metadataBase` no layout (via `src/lib/site.ts` — `siteBaseUrl` movido de `payments/config`).
- **Limpeza**: SVGs default do Next removidos de `public/` (só `logo.png` + `favicon.ico`).

### Trabalho 18/12/2026 (extract WhatsApp + git pull)

- **`git pull` feito**: `a0a4ae5 → 0af40ab` (fast-forward, 3 commits dos colegas — pagamentos Stripe/PayPal/Multicaixa, trailers de séries, i18n es/fr, SEO). **`npm install` necessário** após o pull (42 pacotes novos: `stripe`, `@paypal/*`).
- **Extract WhatsApp corrido** (`FilmesConteudo/scripts/extrair/extrair.js`, CDP 9222): `mensagens.json`/`mensagens.md` = 145 mensagens na altura (103 passo B + 42 órfãs desbaralhadas).
- **Extract reconstruído em ordem cronológica** (`FilmesConteudo/scripts/extrair/reconstruir.js`): **161 mensagens, 10 secções com datas absolutas** — 02/12 (1), 03/12 (1), 04/12 projecto (36), 05/12 filmes+livros 1–3 (28), 06/12 livros 4–5 (14), 07/12 livros 6–9 (40), 08/12 livros 10–11 (17), 10/12 livros 12–13 (16, de `chat.md`), 16/12 chamadas+HandBrake (4), 17/12 placeholder+poster (4). Datas atribuídas por cronologia lógica (anomalia do DOM descartada); horários verificados ascendentes em todas as secções. Depois: `organizar.js` → `separar-por-data.js` → `organizar-links.js` corridos (textos/ = 10 ficheiros; links = 25 únicos — 13 YouTube, 11 lojas, 1 outro).
- **Mensagens novas 16–17/12/2026** (detalhe completo em `FilmesConteudo/extracao/Fidel Vado/whatsapp/02_estado-18-12-2026.md`):
  - 16/12: chamadas perdidas 11:24/11:27/17:34 (IN), 21:45 (OUT 12 min), foto OUT 22:06 + "Foto / Quanto a videos privados!" 22:07, link HandBrake 22:08 (IN), nota de voz 0:54 às 22:23 (IN, não transcrita).
  - 17/12: chamadas 10:43/11:17 (OUT), "Bom dia irmão" 10:44 (OUT), YouTube `XBH68apaA4k` 11:21 (IN), "filme a virgem princesa em ingles" 11:21, "tambem ja mandei o poster em portugues e ingles" 11:22.
  - Última mensagem do chat = 17/12 11:22 (nada mais novo às 01:06 de 18/12).
- **Site**: link `XBH68apaA4k` **já está** no `seed.sql` (sinopse EN já lá) — sem alteração. **Poster PT/EN não está no chat** (não há imagem para lá das nossas) — pedir ao Fidel/procurar noutro canal. HandBrake = ferramenta, sem acção.
- **Lacunas**: mensagens de 10/12 (livros 12–13) **não aparecem** no DOM actual (possivelmente apagadas) — conteúdo já no site e preservado em `chat.md`/`whatsapp/*.md`; 11/12 tem 1 registo de chamada; anomalia de separadores de data duplicados no DOM = artefacto de virtualização (diagnosticado, usar cronologia lógica).
- **Commit/push da ronda**: `4a91839` (extract reconstruído + esta nota) — **push feito**.

### Trabalho 18/12/2026 — 2.ª ronda (capas + DOCX)

- **Capa Polyglots**: Amazon `I/71Vr7QUHFNL` = 126 KB — **upload OK** (verificado remoto).
- **DOCX Fast and Pray**: já existia local (`Fast-and-Pray-40-days.docx`, 710 458 B) e **já estava no bucket `media`** — pendentes 1/13 por verificar (download concluído em sessão anterior).
- **Capa 40 Days**: fontes Amazon/OpenLibrary esgotadas na 2.ª ronda; **resolvido na 3.ª** via AbeBooks ISBN `9789371391429` (`_SL1500_` = 1217×1500).
- **WhatsApp CDP**: `node FilmesConteudo/scripts/abrir/whatsapp.js` (perfil `FilmesConteudo/profile`, porta 9222).

### Trabalho 18/12/2026 — 3.ª ronda (pendentes 1–13)

- **P1 + P13 DOCX Fast and Pray**: **FEITO** — ficheiro local 710 458 B + remoto `media/livros/40-days-nights-prayer-fast-full-moon/livro-original.docx` (GET 200, mesmo tamanho). Script `baixar-fast-and-pray.js` já não é necessário para este ficheiro.
- **P2 Capa 40 Days**: **FEITO** — AbeBooks ISBN `9789371391429` devolveu capa correcta («40 DAYS AND NIGHTS PRAYER FAST START AT FULL MOON», Faria f / Yeshua Nzambi) 1217×1500 / 115 KB; local + upload `covers` (200). Substituiu placeholder 406×500.
- **P12 Upload Polyglots**: **FEITO** — remoto 126 353 B = local.
- **P8 Poster PT/EN**: ~~**FEITO (versões 04/12)** — `001_image.jpg` = cartaz PT → `poster.jpg`; `002_image.jpg` = cartaz EN → `backdrop.jpg`~~ — **ENGANO, corrigido a 21/12**: `001` era uma captura de WhatsApp e `002` um comprovativo Multicaixa (apareciam no hero). O cartaz a sério é `003_image.jpg` (1066×1600), já carregado para `poster.jpg` e `backdrop.jpg` (local + remoto). O backdrop anterior ao fix era o extrato bancário (`004_image.jpg`, removido). Reenvio de 17/12 continua fora do chat.
- **Extrato bancário removido**: `imagens/004_image.jpg` apagado; referências em `mensagens.json`/`mensagens.md`/`textos/03_04-12-2026.md` substituídas por «[imagem removida — extrato bancário]». `FilmesConteudo/` e `supabase/storage/` são gitignored — só o estado remoto/importa para o site.
- **P3 Capa `fixing-women`**: **continua sem fonte** — imagens do DOCX são fotos pessoais (não capa); AbeBooks «Fixing Women Faria» devolve livros alheios (Mommy Mafia, etc.). Pedir ao Fidel.
- **P4 Autores**: `fixing-women` e `lets-have-a-baby-children-special` continuam com `author_id = null` no remoto. Conversa não atribui autor explicitamente (seed diz «por confirmar»); `download-covers.js` sugere Faria Valdemiro / Fidelino mas é guess — **não aplicar sem confirmação**.

### Trabalho 21/12/2026 — 4.ª ronda (paywall total + capas próprias)

- **Paywall total**: todos os filmes e livros passaram de `free` → `premium` no remoto (8 filmes, 13 livros; verificado por REST). Defaults nos formulários admin (`movie-form`, `book-form`, `series-form`, `seasons-manager`) e nas submissões aprovadas (`submissions.ts`) passaram também a `premium`.
- **Capas dos filmes migradas de `i.ytimg.com` para o bucket `covers`**: 8 posters em `covers/filmes/<slug>/poster.jpg` (+ backdrop PT/EN do «A virgem princesa») — locais em `supabase/storage/covers/filmes/**`, remoto GET 200 (9/9). `seed.sql` actualizado (poster_path próprio + `premium`); `scripts/entrega-remota.js` fez a migração remota (download maxres/sd/hqdefault → upload → PATCH BD).
- **Trailers só para subscritores**: `filmes/[slug]` e `series/[slug]` só mostram o trailer com `hasPremium`; na home `trailerUrl` só é passado com subscrição activa.
- **Previews YouTube removidos do `media-card`** (só ficheiros próprios fazem hover-preview) — o embed não pode expor vídeo/canal fora do paywall. `youtube-player` com `iv_load_policy=3&playsinline=1`.
- **Novo plano «Vez única»**: 1 500 AOA / 24 h (`seed.sql` + `scripts/seed-plans-remote.js`, já semado no remoto — 4 planos activos). Plural «dia/dias» corrigido (`premium.day` em pt/en/es/fr).
- **Séries**: continua 0 registos no remoto (depende do cliente).
- **Hero com comprovativo (bug do fix de 18/12) — corrigido 21/12**: o backdrop do hero (`a-virgem-princesa-africana`) era o comprovativo Multicaixa e o poster era uma captura de WhatsApp, porque o fix de 18/12 usou `001`/`002` por engano. Substituídos pelo cartaz real `003_image.jpg` (1066×1600) em `poster.jpg` + `backdrop.jpg` (local + bucket, GET 200 / 391 026 B); `002_image.jpg` apagado do arquivo; as 8 capas dos filmes verificadas uma a uma (nenhuma outra com/screenshot). Home produção confirmada a apontar para os URLs `covers/...` certos, 0 `i.ytimg.com`.
- **Deploy de produção (21/12)**: https://cinebooktunnel.com — projecto Vercel `samas-projects-9fc3c506/faria-film`, CLI autenticado (`jeronimosamaina239898-7469`), env vars de produção definidas (Supabase + admin + `NEXT_PUBLIC_SITE_URL`), Google OAuth activo no Supabase. (O domínio `faria-film.vercel.app` foi substituído pelo domínio oficial; 308 permanente para `cinebooktunnel.com`.) Verificado no ar: `/`, `/pt`, `/en`, filmes/livros/premium/séries/entrar, robots, sitemap = 200; plano «Vez única» visível; 8 capas `covers` e 0 `i.ytimg.com`. **Sem chaves Stripe/PayPal/Multicaixa** (checkout inoperante até chegarem). Redirect URLs do Auth só se confirmam no dashboard.
- **Verificações 21/12**: `npm test` **102/102** ✓ · `npm run lint` 0 erros ✓ · `npm run build` 0 erros/0 avisos ✓ · remoto verificado (access, posters, planos).

### Trabalho 25/12/2026 — 5.ª ronda (géneros)

- **Terror escondido da frente pública, BD intacta**: constante `HIDDEN_GENRE_SLUGS` + `isHiddenGenreSlug()` em `src/lib/queries.ts`; filtrado em `getGenres()`, `listBookGenres()` e `getBookGenres()`. Chips de `/filmes`, `/livros`, `/series`, `/pesquisa`, formulário Submeter e home deixam de mostrar; **admin mantém** (usa `listAdminGenres`). Deep-link `?genero=terror` normalizado para vazio nas 4 páginas de lista. Reversível — para voltar a mostrar, remover `"terror"` do set.
- **Novo género «Teatro»**: BD remota (14 géneros) via `scripts/add-genres.js` (idempotente, service key via Node — a chave é bloqueada em pedidos PowerShell/REST); `seed.sql` + dicionários pt/en/es/fr (`Teatro`/`Theater`/`Teatro`/`Théâtre`) + ícone `teatro: Theater` em `genre-filter.tsx` (comedia passou a `Smile`, drama a `Drama` para não duplicar ícones).
- **Documentário**: já existia (BD + 4 idiomas + chip em `/filmes`) — sem acção; só não aparece na home porque nenhum filme está marcado com esse género.
- **Capas reais de `public/capas-filmes`** (6 PNG) confirmadas publicadas: convertidas (sharp q88), no espelho local e no bucket `covers` byte-idênticas (MD5) — 4 posters substituíram as thumbs YouTube e `um-dia-de-fe` tem poster + backdrop próprios. **Por confirmar**: o ficheiro `Romance na sanzala.png` parecia conter o cartaz de «Um Dai de Fé» na visualização — verificar no site que o card de Romance na sanzala mostra a capa certa (se estiver trocado, corrigir o mapeamento em `scripts/add-covers.js` e correr de novo).
- **Verificações 25/12**: `npm test` **104/104** ✓ · `npm run lint` 0 erros ✓ · `npm run build` 0 erros ✓ · SSR local confirmado (0 links `genero=terror` em `/pt/filmes`, `/pt/livros`, `/pt/pesquisa`, `/pt/submeter`; chip Teatro presente; BD remota com 14 slugs).

### Trabalho 27/12/2026 — 6.ª ronda (Cinebook + capa trailer + extract + questionário INICIADO)

**Estado: PARADO a pedido do utilizador ("salve tudo processo detalhado e para tudo") — retomar nos pontos marcados COMO NÃO FEITO abaixo.**

1. **Rebranding do título do separador → "Cinebook"** — **FEITO** (utilizador escolheu "Cinebook" sobre "Cinebooktunnel"):
   - `src/app/[locale]/layout.tsx`: `title.template` = `%s · Cinebook`, `openGraph.siteName` = `Cinebook`, alt da imagem OG = `Cinebook`.
   - `src/messages/{pt,en,es,fr}.json` → `meta.title` = `Cinebook — …` (4 idiomas).
   - ~~NOTA: só mudou o TÍTULO/branding do separador~~ — **RESOLVIDO 27/12 (7.ª ronda)**: troca total feita (ver «Trabalho 27/12 — 7.ª ronda»).
2. **Capa (poster) por cima do vídeo do trailer** — **FEITO**:
   - `src/components/player/trailer-player.tsx`: reescrito — nova prop `poster?: string | null`. YouTube: mostra capa + botão play por cima; ao carregar, arranca o iframe (`started`). Vídeo direto: usa atributo `poster` do `<video>`.
   - `src/components/player/youtube-player.tsx`: nova prop `autoplay?: boolean` → acrescenta `&autoplay=1` ao embed.
   - Ligado em: `filmes/[slug]/page.tsx` (`poster={backdrop ?? poster}`), `series/[slug]/page.tsx` (idem), `trailer-modal.tsx` (nova prop `poster`), `hero.tsx` (passa `item.imageUrl`).
   - Verificado: lint 0 erros, `tsc --noEmit` limpo, `npm test` **104/104** ✓ (corrido ANTES das alterações do questionário).
3. **Extract WhatsApp 27/12** — **FEITO**:
   - `playwright` instalado como devDependency (`npm install -D playwright`; usa `channel: "chrome"` — não descarrega browsers).
   - `node scripts/whatsapp-extract.js Fidel 60` → 1.ª corrida 0 msgs (chat não carregou); 2.ª corrida → **15 mensagens** em `FilmesConteudo/extracao/Fidel Vado/whatsapp/mensagens-2026-12-27-00-42.md`.
   - Conteúdo: airmore.ai / 4kvideoupscaler.com (ferramentas de upscale de vídeo), checkout `spaceship.com` (compra de domínio?), "Express: 926717730.", "Jeronimo D.", "Cinebooktunnel.com ?" + "cinebooktunnel.com" + "correto", "50 mil no iban do cleusio". Sem pedido novo de conteúdo para o site.
   - Perfil Playwright: `%TEMP%\opencode\wa-profile` (login persistido, 2.ª corrida não pediu QR).
4. **QUESTIONÁRIO DE AVALIAÇÃO DE CONTEÚDO (7 perguntas + declaração)** — **FEITO 27/12 (2.ª sessão)**:
   - Utilizador forneceu o questionário completo (7 perguntas Sim/Não sobre temas LGBT, Bíblia, ocultismo, nudez, violência, ódio/drogas + confirmação de veracidade) e a DECLARAÇÃO DO CRIADOR. Objetivo: os criadores preenchem ao submeter, para a equipa saber que tipo de conteúdo foi posto.
   - **FEITO**: textos adicionados aos 4 dicionários em `submit.*` (`questionnaireTitle`, `questionnaireIntro`, `questions[7]` array, `yes`, `no`, `declarationLabel`, `declaration`, `questionnaireRequired`) em `pt.json`, `en.json`, `es.json`, `fr.json`.
   - **FEITO (27/12, 2.ª sessão)**:
     a. UI no `src/app/[locale]/submeter/components/submit-form.tsx` — secção com as 7 perguntas em radios Sim/Não + checkbox da declaração; envio bloqueado com `dict.submit.questionnaireRequired` se incompleto (inclui pergunta 7 ≠ "Sim" e declaração por aceitar); `resetFields()` limpa respostas.
     b. Respostas no `payload.questionnaire = { q1..q7: "yes"|"no", declaration: true }` + validação server-side em `src/lib/actions/submissions.ts` via `questionnaireSchema` (`src/lib/questionnaire.ts` — `strictObject`, q7 literal `"yes"`, declaration literal `true`). **Só no CREATE** — o approve (`admin/submissions.ts`) não exige, para submissões antigas continuarem a poder ser aprovadas.
     c. `SubmissionDetail` em `src/app/[locale]/admin/submissoes/components/submissions-table.tsx` mostra o questionário formatado: cada pergunta + badge (q1–6 "Sim" = alerta âmbar, "Não" = verde; q7 "Sim" = verde) + declaração aceite/sim-não. Submissões antigas sem `questionnaire` não mostram a secção.
     d. `npm test` **112/112** ✓ (8 novos em `tests/questionnaire.test.ts`) · `npm run lint` 0 erros ✓ · `npx tsc --noEmit` limpo ✓ (corrigido erro pré-existente em `src/lib/seo.ts`: Next 16 já não exporta `OpenGraph` de `next` — derivado de `NonNullable<Metadata["openGraph"]>`).
   - **Decisão (utilizador, 27/12)**: perguntas 1–6 com "Sim" **não bloqueiam** — só alertam o admin (badge âmbar no detalhe). Pergunta 7 tem de ser "Sim" e a declaração tem de ser aceite (bloqueiam no cliente e no servidor).
5. **Verificações 27/12** (após título + trailer, ANTES do questionário): `npm test` **104/104** ✓ · `npm run lint` 0 erros ✓ · `npx tsc --noEmit` limpo ✓.
6. **git status (27/12)** — **COMMITADO + PUSH 27/12 (2.ª sessão)**: toda a árvore de trabalho foi commitada (inclui trabalho anterior a esta ronda — SEO, páginas, dicionários, etc.). Fora do commit: `FATURAS/`, `i.md` (lixo/pessoais — não commitar).

### Trabalho 27/12/2026 — 7.ª ronda (rebranding total: Cinebooktunnel + Angola Mbanza Filmes)

**Decisão do utilizador (27/12)**: a marca é **Cinebooktunnel** (não "Cinebook") e a empresa responsável é **Angola Mbanza Filmes** (não "Luar Company"). "Faria Film" **não pode aparecer em lugar nenhum**.

- **Marca "Cinebook" → "Cinebooktunnel"** em todo o `src/`: `SITE_NAME` (`src/lib/seo.ts`), template do título (`layout.tsx`), alt do logo, aria-label da navbar, `meta.title/description`, descrições de filmes/séries/livros, textos "Sobre", registerSubtitle, termos/privacidade e ids `sobre-cinebooktunnel` (4 idiomas).
- **Empresa "Luar Company" → "Angola Mbanza Filmes"**: herói da home (`page.tsx`), footer (split de destaque + copyright), `company.name` (`src/lib/company.ts`), `meta.description`, `aboutP1`, `footer.company` (pt/en/es/fr) — gramática corrigida por idioma (`An…`, `d'Angola…`, `Uma plataforma de…`).
- **"Faria Film" removido** de: 12 strings nos 4 dicionários, logo alt, navbar aria-label, comentário de `company.ts`, cabeçalhos de `seed.sql`/`schema.sql`, `README.md`, `STATUS-ENTREGA.md`, `SEO-PLANO.md`, `PLANO-HOME.md`, `PEDIDO-CLIENTE.md` e deste ficheiro. **Mantidos** (factuais/nomes próprios): nomes de autores (Faria F. Valdemir, Valdemiro de Faria), caminhos/repo/Vercel `faria-film`, nome remoto Supabase `Fariasfilms`, histórico em `FilmesConteudo/`.
- `package.json`/`package-lock.json`: `name` → `cinebooktunnel`.
- Logo/OG-cover (`public/logo.png`, `public/og-cover.png`) já mostram **ANGOLA MBANZA FILMES** — sem alteração.

### Pendente / bloqueado (excluindo DOCX→PDF)

1. ~~**DOCX `Fast and Pray (1) (1).docx`**~~ — **FEITO 18/12** (local + bucket `media`).
2. ~~**Capa 40 Days**~~ — **FEITO 18/12** (AbeBooks 1217×1500).
3. **Capa de `fixing-women`** — sem fonte fiável (DOCX sem capa; AbeBooks sem resultado). **Pedir ao Fidel.**
4. **Autores por confirmar**: `fixing-women` e `lets-have-a-baby-children-special` com `author_id = null` — **pedir ao Fidel** (não guess).
5. **`plans` com preços oficiais** — 4 planos semados com valores de exemplo (Vez única 1 500 · Mensal 5 000 · Trimestral 12 000 Kz · Mensal 5 USD) — **confirmar com o Fidel**. **`series` vazias** — pendente de dados do utilizador (ou esconder o separador).
6. **Livros sem `file_path`** (esperado sem DOCX→PDF): `threesome`, `fixing-women`, `wedding-day`, `marry-virgin-in-your-twenties`, `40-days-nights-prayer-fast-full-moon`.
7. **Marcas/planos de pagamento AOA** vazios (ocultos por desenho).
8. ~~**Poster PT/EN** do «A virgem princesa»~~ — **FEITO 18/12** com as versões de 04/12 (PT=poster, EN=backdrop). Reenvio 17/12 não chegou ao chat — se Fidel tiver versões novas, substituir.
9. **Nota de voz 16/12 22:23 (0:54)** — conteúdo não transcrito; pedir por texto se for informação útil.
10. ~~**Extract WhatsApp**: reconstruir `mensagens.md`/`mensagens.json` em ordem cronológica~~ — **FEITO 18/12** (161 msgs, 10 secções; ver «Trabalho 18/12»).
11. ~~**`git push`**~~ — **FEITO 18/12** (`4a91839` + follow-ups).
12. ~~**Upload capa Polyglots**~~ — **FEITO** (remoto = local 126 353 B).
13. ~~**`scripts/baixar/baixar-fast-and-pray.js`**~~ — **N/A** (DOCX já obtido por outra via).
14. ~~**QUESTIONÁRIO DE CONTEÚDO — terminar**~~ — **FEITO 27/12** (ver «Trabalho 27/12» ponto 4; testes 112/112 ✓ lint ✓ tsc ✓).
15. ~~**Commit + push da 6.ª ronda**~~ — **FEITO 27/12** (questionário + Cinebook + capa trailer + playwright + SEO + dicionários; excluídos `FATURAS/` e `i.md`).
16. ~~**Decidir**: troca total de "Faria Film" → "Cinebook" no site (logo, navbar, termos, etc.) ou só o título do separador (feito).~~ — **DECIDIDO + FEITO 27/12 (7.ª ronda)**: troca total para **Cinebooktunnel** (marca) e **Angola Mbanza Filmes** (empresa).
17. ~~**Decidir**: perguntas 1–6 com "Sim" no questionário — bloqueiam submissão ou só alertam o admin?~~ — **DECIDIDO 27/12**: só alertam o admin (não bloqueiam); bloqueiam só q7 ≠ "Sim" e declaração por aceitar.

## Decisões importantes

- **DOCX→PDF**: utilizador pediu para **não** fazer nesta ronda.
- **`E-book.jpg.jpeg`**: idêntica à capa já carregada do Threesome — sem acção.
- **Método SQL remoto**: preferir **REST insert** (service key) para seeds pequenos; CLI:
  ```
  npx supabase@2.75.0 --workdir <dir> migration up --remote=cgpbmuxklmggcxjkdsru --include-all --yes
  ```
  (estrutura `<workdir>/supabase/migrations/` obrigatória; não duplicar no repo).
- **Perfil Playwright WhatsApp**: `%TEMP%\opencode\wa-profile` (fora do repo — `.wa-profile` na raiz rebenta o Turbopack).
- **ESLint**: `eslint.config.mjs` ignora `scripts/**` e `FilmesConteudo/**`.
- **Upload covers/media**: service key via PUT `/storage/v1/object/<bucket>/<path>` com `x-upsert: true`.
- **Capas públicas**: `/storage/v1/object/public/covers/<path>` (`src/lib/storage.ts:publicCoverUrl`).

## Credenciais / config

- `.env.local` (gitignored) tem `NEXT_PUBLIC_SUPABASE_URL`, anon key e `SUPABASE_SERVICE_ROLE_KEY`.
- **AVISO 21/12**: `ADMIN_ACCESS_PASSWORD` em `.env.local` está com um valor curto (`239898`, 6 caracteres) e **diferente** do que está no Vercel (valor secreto definido a 18/12). Definir o mesmo valor nos dois lotes — o painel /admin usa-o.
- Ref projecto: `cgpbmuxklmggcxjkdsru`.

## Ficheiros relevantes

- `supabase/seed.sql` — catálogo 13 livros + updates idempotentes de capas.
- `supabase/schema.sql` — schema + policies storage.
- `supabase/storage/covers/livros/**/cover.jpg` — capas locais.
- `supabase/storage/media/livros/polyglots-bible-study-book-of-mark/livro.pdf`.
- `scripts/download-covers.js`, `scripts/finalize-covers.js`, `scripts/upload-storage.js`.
- `scripts/whatsapp-extract.js` — extract de mensagens Playwright.
- `scripts/whatsapp-download-files.js` / `whatsapp-download-docx.js` — descarga de anexos.
- `scripts/fetch-new-covers.js` — capas Amazon/OpenLibrary dos livros novos.
- `src/lib/storage.ts`, `src/lib/books-data.ts`, `src/lib/company.ts`.
- `FilmesConteudo/chat.md` / `chat.txt` — export WhatsApp completo (fonte preferida).
- `FilmesConteudo/extracao/Fidel Vado/whatsapp/` — extract + notas (01 = livros 10/12; **02 = estado extract 18/12**).
- `FilmesConteudo/extracao/Fidel Vado/documentos/` — PDFs e DOCX originais.

## Próximos passos sugeridos

1. ~~**Extract**: reconstruir `mensagens.md`/`mensagens.json` em ordem cronológica e correr os organizadores~~ — **FEITO 18/12**.
2. ~~Descarregar DOCX do 40 Days e carregar para `media`~~ — **FEITO**.
3. ~~Melhorar capa do 40 Days~~ — **FEITO** (AbeBooks 1217×1500).
4. Pedir ao Fidel a **capa do Fixing Women** (e confirmar se há poster novo de 17/12).
5. Confirmar **autores** de `fixing-women` e `lets-have-a-baby` com o Fidel.
6. Pedir **preços dos planos** e dados de **séries**.
7. Quando quiser DOCX→PDF: LibreOffice via winget.
8. Correr `npm test && npm run lint && npm run build` após qualquer alteração ao site.
9. Quando a ronda terminar: **`git push`** (só `CONTINUACAO.md` e código rastreado — storage/FilmesConteudo são gitignored).

### Verificações 18/12/2026 (após reconstrução)

- `npm test` 97/97 ✓ · `npm run lint` 0 erros ✓ · `npm run build` 129 rotas, 0 avisos ✓ (requereu `npm install` primeiro pelas deps dos colegas).

### Verificações 18/12/2026 (3.ª ronda — só storage/remoto, sem alterações de código)

- Remoto verificado por HEAD: capa 40 Days 115 231 B · Polyglots 126 353 B · poster PT 103 966 B · backdrop EN 80 142 B · DOCX 40 Days 710 458 B · `fixing-women` cover = 404 (esperado).
- Extrato bancário removido do extract local; backdrop remoto já não o contém.

### Verificações 18/12/2026 (após rebase + push)

- `git pull --rebase` integrou 3 commits dos colegas (`6eca7de`, `1668cf9`, `3991bfa` — auth redirects, media card hover, trailer fallback) sem conflitos; **push `9d7c852` OK** (main = origin/main).
- `npm test` **102/102** ✓ (5 testes novos de `format` vindos dos colegas) · `npm run lint` 0 erros ✓ · `npm run build` 129 rotas, 0 avisos ✓.
- `package.json`/`package-lock.json` inalterados pelos colegas — `npm install` não foi preciso nesta ronda.

## Inventario conversa (referência)

- **8 filmes** (12 links YouTube = 8 filmes + 4 trailers).
- **13 livros** (livros 1–11 + 12 Polyglots + 13 40 Days).
- **3 autores**: Faria F. Valdemir, Yeshua Nzambi, A.D.I. Books.
- **14 géneros** (Terror escondido no site via `HIDDEN_GENRE_SLUGS`, mantido na BD/admin; Teatro novo 25/12).
- Contactos e capas conforme acima.

## Como retomar noutro chat

> Continua o projecto Cinebooktunnel a partir de `CONTINUACAO.md`. **Estado 27/12 (7.ª ronda, COMMITADA + PUSH + DEPLOY)**: rebranding total — marca **Cinebooktunnel** e empresa **Angola Mbanza Filmes** em todo o `src/` (4 idiomas) + docs; "Faria Film" e "Luar Company" eliminados do site (excepto nomes de autores e identificadores infra); h1 da home escondido (`sr-only` — sem título visível em cima do hero). Commit `77012e6` + deploy `npx vercel --prod` verificados no ar (200; 0 "Faria Film"/"Luar Company"/"Cinebook" solto; 40× Cinebooktunnel, 13× Angola Mbanza Filmes). Antes disto: **capa por cima do trailer** implementada; extract WhatsApp 27/12 feito; **questionário de avaliação de conteúdo TERMINADO**. Pendentes anteriores mantêm-se: capa `fixing-women`, autores (2), preços, séries, chaves de pagamento, nota de voz, «Romance na sanzala». DOCX→PDF excluído. `supabase/storage/` e `FilmesConteudo/` gitignored. **Não commitar**: `FATURAS/`, `i.md`.

Passos rápidos: (1) ~~terminar o questionário~~ **FEITO**, (2) ~~commit + push~~ **FEITO**, (3) deploy `npx vercel --prod`, (4) pedir ao Fidel pendentes (ver `PEDIDO-CLIENTE.md`), (5) actualizar esta nota.

Ou exporta a sessão:

```
opencode export ses_da2603f81ffew0O68EtLOqUA5Q
```
