# Faria Film — Estado do Projeto para Apresentação

**Data:** 16 de dezembro de 2026
**Repositório:** https://github.com/josefortunafortuna54-byte/Faria-Film
**Branch:** `main`

---

## 1. Resumo executivo

O site está funcional e pronto para demonstração nas áreas principais: catálogo de filmes e livros, pesquisa, página inicial, registo e páginas legais. As áreas de **login** e **premium** estão, a propósito, com um aviso **"Brevimente"** — serão entregues numa próxima fase.

### Verificações automáticas (tudo verde)
| Verificação | Resultado |
|---|---|
| Testes (`npm test`) | ✅ 97/97 a passar |
| Lint (`npm run lint`) | ✅ 0 erros |
| Type-check (`npx tsc --noEmit`) | ✅ 0 erros |
| Build (`npm run build`) | ✅ 129 rotas, 0 avisos |

---

## 2. O que está pronto

### Páginas públicas
- **Início** — hero, Top 10, linhas de filmes/documentários/curtas, estado vazio elegante
- **Filmes** — filtros, paginação, player de YouTube na página de detalhe (8 filmes com pôster e trailer)
- **Livros** — 13 livros com capa, leitor PDF/EPUB com progresso e lógica de paywall
- **Séries** — interface completa (temporadas/episódios) — *aguarda dados na base de dados*
- **Pesquisa** — pesquisa cruzada (filmes/livros/séries) com paginação
- **Registo** — formulário com validação Zod + Supabase Auth
- **Contacto / Privacidade / Termos** — conteúdo completo em PT e EN
- **Submissão de conteúdo** — fluxo público → moderação no admin
- **Autores** — página de autor com obras

### Área de administração (17 páginas)
Dashboard, CRUD de filmes, séries, livros, autores, géneros, temporadas, utilizadores, subscrições, pagamentos, planos e fila de submissões — todos os links funcionam.

### Infraestrutura
- **i18n PT/EN** — 477 chaves por idioma, 0 em falta
- **Segurança** — RLS no Supabase, headers de segurança, sem segredos no repositório
- **Branding** — favicon, logo, Open Graph/Twitter, fontes Anton + Inter
- **Documentação** — `README.md` (setup/deploy) e `CONTINUACAO.md` (estado real)

---

## 3. O que falta (roadmap)

### 🔴 Bloqueadores para entrega
1. **Login e Premium** — atualmente com "Brevimente"; sem login ficam bloqueados favoritos, perfil, histórico, leitura e checkout. *Decidir: manter o aviso ou ativar já.*
2. **Planos Premium** — tabela `plans` vazia; é preciso definir **preços oficiais** (Kz/USD) para semear.
3. **Dados de pagamento** — morada da empresa e contas AOA/Multicaixa vazios em `src/lib/company.ts`.
4. **Migrações** — ✅ `stripe` e `search-indexes` aplicadas ao Supabase remoto (16/12).

### 🟡 Conteúdo
5. **Séries** — 0 registos na base de dados (a secção aparece vazia); popular ou esconder o separador.
6. **Livros incompletos** — 5 sem ficheiro (`40-days`, `threesome`, `wedding`, `marry-virgin`, `fixing-women`); `fixing-women` sem capa e sem autor; `lets-have-a-baby` sem autor.
7. **Filmes** — apenas 8, todos gratuitos, sem classificação (rating 0).

### 🟠 Deploy / Segurança
8. **`ADMIN_ACCESS_PASSWORD`** — ✅ reforçada (48 caracteres hex, 16/12); **definir o mesmo valor no Vercel**.
9. **Variáveis de ambiente no Vercel** — definir as 3 do Supabase + `ADMIN_ACCESS_PASSWORD` + `ADMIN_EMAIL` (ver `.env.example`).
10. **`npm run build`** — ✅ build de produção verificada (16/12): 129 rotas, 0 avisos.

### ⚪ Polimento
11. ✅ Páginas de erro: `error.tsx`, `not-found.tsx`, `sitemap.ts`, `robots.ts`, `metadataBase` (16/12).
12. ✅ SVGs default do Next removidos de `public/` (16/12).
13. Rever textos legais (falta identificação fiscal/morada da empresa).
14. Pasta `FilmesConteudo/` (dados locais de scraping) não deve seguir para o servidor — está ignorada pelo Git.

---

## 4. Como correr localmente

```bash
npm install
cp .env.example .env.local   # preencher as variáveis do Supabase
npm run dev
```

Testes / qualidade:
```bash
npm test
npm run lint
npx tsc --noEmit
```

Deploy: ver `README.md` (Vercel + Supabase).

---

## 5. Próximos passos sugeridos

1. Decidir sobre login/premium (ativar ou manter "Brevimente")
2. Definir preços dos planos → semear `plans`
3. Completar conteúdo (séries, livros em falta)
4. Definir variáveis de ambiente no Vercel (Supabase + `ADMIN_ACCESS_PASSWORD` + `ADMIN_EMAIL` + `NEXT_PUBLIC_SITE_URL`) e fazer deploy
