# Continuação — Faria Film (estado)

> Exportado de: sessão opencode `ses_da2603f81ffew0O68EtLOqUA5Q` + trabalho posterior sobre capas + 16 mensagens 10/12/2026.
> Data: 2026-12-10 · **Actualizado: 2026-12-16** (sessões `ses_d80dc930…`, `ses_d8042e7f…`)
> Directório: `C:\Users\Noturno\Desktop\DEV\Faria-Film` → `C:\Users\Fortuna\Desktop\Nova pasta\Faria Film\faria-film`

## Objetivo geral

Aplicar ao site Faria Film tudo o que foi pedido na conversa WhatsApp com **Fidel Vado** — filmes, livros, contactos e capas — organizado e **sem faltas nem repetições**. DOCX→PDF ficou **excluído a pedido do utilizador**.

## Estado actual (verificado)

### Concluído

- **Supabase remoto** (`cgpbmuxklmggcxjkdsru`): schema + seed aplicados; 8 filmes, **13 livros**, 3 autores, 13 géneros, 0 duplicados.
- **Buckets**: `covers` (público), `media` (privado), `proofs` (privado).
- **Storage livros**: 16/16 ficheiros originais + **PDF Polyglots** (13 MB) em `media/livros/polyglots-bible-study-book-of-mark/livro.pdf`.
- **Contactos**: `src/lib/company.ts` — `filmesamc@gmail.com`, `+244 973 984 035`, PayPal `africandreaminvestments@gmail.com`.
- **Página de contacto** actualizada (tel:/mailto:) + chaves i18n pt/en.
- **Capas de filmes**: `a-virgem-princesa-africana` com poster+backdrop no bucket; restantes usam thumbs YouTube no seed.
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
| **polyglots-bible-study-book-of-mark** | ~1500 (SL) | Amazon `I/71Vr7QUHFNL` |
| **40-days-nights-prayer-fast-full-moon** | 500 (placeholder) | Amazon P/9371391421 — **melhorar se possível** |

### Livros novos (10/12/2026 — 16 msgs WhatsApp)

| # | slug | ficheiro | capa | autor | BD |
|---|------|----------|------|-------|-----|
| 12 | `polyglots-bible-study-book-mark` → `polyglots-bible-study-book-of-mark` | PDF 13 MB ✓ local + bucket `media` | ✓ bucket `covers` | A.D.I. Books | ✓ 201 |
| 13 | `40-days-nights-prayer-fast-full-moon` | DOCX 694 kB — **não descarregado** (visualizador WA); `file_path = null` | ✓ (fraca) | Faria F. Valdemir | ✓ 201 |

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

### Pendente / bloqueado (excluindo DOCX→PDF)

1. **DOCX `Fast and Pray (1) (1).docx`** — não descarregou do WhatsApp (viewer não expõe botão download estável). Guardar manualmente em `FilmesConteudo/extracao/Fidel Vado/documentos/Fast-and-Pray-40-days.docx` e upload para `media/livros/40-days-nights-prayer-fast-full-moon/livro-original.docx`.
2. **Capa 40 Days** — placeholder 500px; rebuscar imagem melhor se houver fonte.
3. **Capa de `fixing-women`** — sem fonte fiável.
4. **Autores por confirmar**: `fixing-women` e `lets-have-a-baby-children-special` com `author_id = null`.
5. **`plans` e `series` vazios** — pendente de preços/dados do utilizador.
6. **Livros sem `file_path`** (esperado sem DOCX→PDF): `threesome`, `fixing-women`, `wedding-day`, `marry-virgin-in-your-twenties`, `40-days-nights-prayer-fast-full-moon`.
7. **Marcas/planos de pagamento AOA** vazios (ocultos por desenho).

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
- `FilmesConteudo/extracao/Fidel Vado/whatsapp/` — extract + notas das 16 msgs novas.
- `FilmesConteudo/extracao/Fidel Vado/documentos/` — PDFs e DOCX originais.

## Próximos passos sugeridos

1. Descarregar à mão o DOCX do 40 Days e carregar para o bucket `media`.
2. Melhorar capa do 40 Days (500px).
3. Pedir ao Fidel a **capa do Fixing Women**.
4. Confirmar **autores** de `fixing-women` e `lets-have-a-baby`.
5. Pedir **preços dos planos** e dados de **séries**.
6. Quando quiser DOCX→PDF: LibreOffice via winget.
7. Correr `npm test && npm run lint && npm run build` após qualquer alteração.

## Inventario conversa (referência)

- **8 filmes** (12 links YouTube = 8 filmes + 4 trailers).
- **13 livros** (livros 1–11 + 12 Polyglots + 13 40 Days).
- **3 autores**: Faria F. Valdemir, Yeshua Nzambi, A.D.I. Books.
- **13 géneros**.
- Contactos e capas conforme acima.

## Como retomar noutro chat

> Continua o projecto Faria Film a partir de `CONTINUACAO.md`. Estado: 13 livros no remoto; migrações stripe+search-indexes aplicadas; polimento (404/error/sitemap/robots) feito; falta DOCX 40 Days + capa fixing-women + autores/planos + vars Vercel. DOCX→PDF excluído.

Ou exporta a sessão:

```
opencode export ses_da2603f81ffew0O68EtLOqUA5Q
```
