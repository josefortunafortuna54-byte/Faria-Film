# Plano — Home cinematográfico (Cinebooktunnel)

> Data: 2026-12-10 · Estado: **planeado, por implementar**
> Referência visual: `Nova UI.jpeg` (mockup ZSTREAM)
> Escopo acordado: **home + componentes `media/*` + `globals.css` + fonte display** (navbar/footer intactos)

## Objetivo

Transformar o home de "amador" para **cinematográfico, moderno e fantástico**, mantendo a estrutura do mockup Nova UI e o contrato actual dos componentes.

O hero passa a ser a peça central: imagem full-bleed com camadas de gradiente/grão/vinheta, crossfade cinematográfico, barras de progresso tipo Netflix, sinopse + CTAs + trailer. As secções ganham hierarquia (kicker + título display), Top 10 com numeração gigante e reveal ao scroll.

---

## Nota prévia (AGENTS.md)

Antes de escrever código, **ler os guias em `node_modules/next/dist/docs/`** — esta versão do Next.js pode divergir dos dados de treino:

- `app/api-reference/components/image.md`
- `app/api-reference/components/link.md`
- `app/api-reference/components/font.md`
- guias de app router / client components conforme necessário

Heed deprecation notices.

---

## Ficheiros a alterar

| Ficheiro | Acção |
|---|---|
| `src/app/[locale]/layout.tsx` | Adicionar fonte Anton (`next/font/google`) → `--font-display` |
| `src/app/globals.css` | `@theme` font-display, grain, vinheta, keyframes, reveal, `prefers-reduced-motion` |
| `src/components/media/hero.tsx` | Reescrita cinematográfica |
| `src/components/media/trailer-modal.tsx` | **Novo** — modal de trailer |
| `src/components/media/reveal.tsx` | **Novo** — reveal ao scroll |
| `src/components/media/row.tsx` | Cabeçalho de `RowSection` + variante `ranked` em `CardSlot` |
| `src/components/media/media-card.tsx` | Prop `rank`, hover com ring gradiente/sweep |
| `src/components/media/genre-filter.tsx` | Eliminar linha duplicada, chips refinadas, Top 10 |
| `src/components/media/more-watching.tsx` | Aside em painel de vidro |
| `src/app/[locale]/page.tsx` | Mapear novos campos do hero, `Reveal`, WelcomeHero redesenhado |
| `src/messages/pt.json` + `src/messages/en.json` | Só se surgir chave nova (ver §i18n) |

---

## 1. Tipografia display

**`src/app/[locale]/layout.tsx`**

- Adicionar **Anton** via `next/font/google` (junto ao Inter existente):
  ```ts
  const anton = Anton({ variable: "--font-anton", subsets: ["latin"], display: "swap" });
  ```
- Aplicar a variável no `<html className={...}>` (tal como `inter.variable`).

**`src/app/globals.css`**

- Em `@theme`:
  ```css
  --font-display: var(--font-anton), var(--font-inter), ui-sans-serif, sans-serif;
  ```
  (gera a utility `font-display` no Tailwind v4)

- **Onde usar:** título do hero, títulos de secção, numerais do Top 10, WelcomeHero. Nunca em corpo de texto.

---

## 2. Textura / motion global — `src/app/globals.css`

- **`.film-grain`** — ruído SVG `feTurbulence` em data-URI, `opacity ~4%`, `mix-blend-overlay`, `pointer-events-none`, `absolute inset-0`.
- **`.vignette`** — `radial-gradient` escuro nas bordas (`inset shadow` visual).
- **Keyframes novos:**
  - `hero-progress` — largura 0→100% em 7s linear (barras do carrossel);
  - `reveal-in` — opacity + `translateY(18px)` → 0;
  - manter `ken-burns`, `hero-fade-in`, `fade-in-up`.
- **`.reveal` / `.reveal.is-visible`** — base e estado visível para a entrada escalonada.
- **Guard global:**
  ```css
  @media (prefers-reduced-motion: reduce) {
    /* desactivar ken-burns, reveal, progresso do carrossel */
  }
  ```

---

## 3. Hero — `src/components/media/hero.tsx` (reescrita)

### Layout / dimensões
- `min-h` **520px (mobile) → 640px (xl)** (hoje: 360–460px, comprimido).
- Mantém grid com aside: `lg:grid-cols-[minmax(0,1fr)_340px] xl:...380px`.

### Camadas de imagem (crossfade)
- Stack de **todos** os slides com `opacity` crossfade (900ms); ken-burns só no activo.
- Ordem de camadas: imagem → scrim esquerdo forte (`linear-gradient(90deg, rgba(0,0,0,.92), transparent 75%)`) → vinheta inferior → glow radial brand → `.film-grain`.
- Imagens: só o slide 0 com `priority`; restantes default (auto).

### Indicadores — barras de progresso (substituem os dots)
- No topo: 1 track por slide (`h-[3px] rounded-full bg-white/25`), a activa anima com `hero-progress` (7s).
- Pausa em hover/focus (estado `paused` já existe).
- Manter `role="tablist"` / `aria-selected` / navegação por teclado.

### Conteúdo
Extender `HeroItem` com: **`synopsis`**, **`kind`** (`movie` | `series`), **`genreNames: string[]`**, **`trailerUrl`**, **`access`** (`free` | `premium`).

Render, por ordem:
1. **Kicker:** `dict.home.featured` + tipo (Filme/Série) + badge `dict.common.free` / `dict.common.premium`;
2. **Título** em `font-display`, gigante, `leading-[0.95]`;
3. **Meta:** ano • ★ rating • duração • classificação etária (pill);
4. **Sinopse** `line-clamp-2`;
5. **CTAs:**
   - **Ver agora** (`dict.home.watchNow`) — branco sólido, ícone Play, liga para `item.href`;
   - **Ver trailer** (`dict.streaming.trailer`) — glass, só se `trailerUrl` (abre modal);
   - fallback sem trailer: **Mais informações** (`dict.home.moreInfo`).

- Botão play flontuante actual → **removido** (os CTAs cobrem).
- Animação de conteúdo por slide: manter `animate-hero-in` (re-key no `item.id`).

---

## 4. Modal de trailer — novo `src/components/media/trailer-modal.tsx`

- Cliente; props: `open`, `url`, `title`, `onClose`.
- Overlay: `fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm`, painel `max-w-5xl aspect-video`.
- Botão fechar, handler `Escape`, lock de scroll do body (`overflow-hidden` no `document.body`).
- Renderiza o **`YoutubePlayer` existente** (`trackProgress=false`).
- Hero mantém o estado `trailerOpen`.

---

## 5. Linhas / secções — `src/components/media/row.tsx`

- **`RowSection`** — novo cabeçalho:
  - kicker: `text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-400`;
  - título: `font-display` (`text-2xl md:text-3xl`);
  - link "Ver tudo" + setas existentes (mantidas);
  - `mb-5`.
- **`CardSlot`** — nova variante `size="ranked"` (numeral ao lado do poster, ver §6).
- **`SectionHeader`** — **não tocar** (usado em filmes/livros/favoritos/pesquisa/detalhe; fora do escopo).

---

## 6. Cards — `src/components/media/media-card.tsx`

- Nova prop opcional **`rank?: number`** → numeral em `font-display` (`text-7xl`, outline via `-webkit-text-stroke: 2px rgba(255,255,255,.35)`, `text-transparent`) posicionado **ao lado** do poster dentro do slot (sem offsets negativos — a row tem `overflow-x-auto`).
- Hover: ring gradiente brand + leve brightening + sweep de brilho; manter `group-hover:-translate-y-1`.
- **API 100% retro-compatível** — `MediaCard` é usado em filmes, livros, favoritos, pesquisa e páginas de detalhe (melhoria coesa, sem breaking changes).

---

## 7. Top 10 + filtro — `src/components/media/genre-filter.tsx`

- **Decisão estrutural:** eliminar a linha **"Filtrados"** — hoje duplica exactamente o conteúdo de "Em alta" (principal sinal amador).
- As **chips passam a filtrar a mesma linha**:
  - sem filtro → **Top 10** com numeração gigante (`rank`);
  - com filtro → lista simples ordenada por `rating`, título passa a ser o **nome do género** (ou "Em alta" por omissão).
- Chips: refinamento — glow brand no activo, ícone, transição suave, `aria-pressed` mantido.

---

## 8. Aside — `src/components/media/more-watching.tsx`

- Painel de vidro: `rounded-3xl border border-white/10 bg-ink-900/60 backdrop-blur p-5`;
- Cabeçalho com título + link "Ver tudo";
- Thumbnails com anel + barra de progresso mais visível;
- Hover coeso com o resto do home.

---

## 9. Página — `src/app/[locale]/page.tsx`

- Mapear os novos campos do hero a partir de `getFeaturedTitles`:
  `synopsis`, `kind`, `genreNames`, `trailerUrl` (`trailer_url`), `access`.
- Envolver cada secção num novo **`<Reveal>`** (`src/components/media/reveal.tsx` — client, IntersectionObserver, adiciona classe `is-visible`).
- **`WelcomeHero`** (fallback sem destaque): mesma linguagem — display font, grain/vinheta, CTAs redesenhados.
- Estrutura mantida: hero+aside → chips/Top10 → biblioteca → documentários → curtas → recomendados → empty state.

---

## 10. i18n

Chaves necessárias **já existem**:

- `home.watchNow`, `home.moreInfo`, `home.featured`, `home.trending`
- `streaming.trailer`, `streaming.movie`/`streaming.series` (tipo no kicker)
- `common.free`, `common.premium`, `common.close`

Só acrescentar `home.top10` se necessário. Qualquer chave nova → **`pt.json` e `en.json`** (UTF-8 **sem BOM**, CRLF — preservar; o `pt.json` começa com `{` + CRLF).

---

## Verificação

1. `npm run lint` → limpo
2. `npm test` → 32/32
3. `npm run build` → ok
4. `npm run dev` → smoke visual em `/pt`:
   - hero: crossfade, barras de progresso, sinopse, CTAs, modal trailer (Escape/fechar);
   - Top 10 com numeração gigante;
   - chips filtram a linha (sem duplicação);
   - reveal ao scroll + grão/vinheta;
   - responsivo **375px** e **1440px**;
   - `prefers-reduced-motion: reduce` desactiva animações.

---

## Riscos / notas

- **`MediaCard` é usado noutras páginas** → polish coeso, API compatível.
- **5 backdrops no hero** → só o 1º com `priority`, restantes default.
- **Anton** com subset `latin` cobre acentos PT (Á, Ã, Ç).
- `pt.json`/`en.json` — não quebrar encoding ao editar (usar edit tool, não rewrite).
- Commit actual pendente: `supabase/seed.sql` modificado + `CONTINUACAO.md` untracked (não relacionados com este plano — não incluir num commit deste trabalho).
