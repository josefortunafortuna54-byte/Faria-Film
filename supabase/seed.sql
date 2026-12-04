-- ============================================================================
-- FARIA FILM — Seed inicial (PREPARAR, NÃO INVENTAR DADOS)
-- ============================================================================
-- Correr NO SUPABASE DEPOIS de schema.sql:
--   SQL Editor → New query → colar este ficheiro → Run
--
-- REGRAS:
--   1. Preencher apenas com dados REAIS da Luar Company / catálogo autorizado.
--   2. Não deixar placeholders como estão no deploy final.
--   3. Slugs: minúsculas, sem acentos, hífens (ex: "coracao-de-africa").
--   4. youtube_url: apenas links YouTube válidos (o player usa embed).
--   5. poster_path / backdrop_path / cover_path:
--        - caminho no bucket "covers" (ex: filmes/meu-filme/poster.jpg)
--        - OU URL https completo
--   6. file_path (livros): caminho no bucket "media" (PDF/EPUB).
--   7. Re-executar é seguro (ON CONFLICT DO NOTHING / upsert por slug).
--
-- Após preencher: validar que status = 'published' no conteúdo a mostrar.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. GÉNEROS (preencher / ajustar à curadoria real)
-- ----------------------------------------------------------------------------
-- Se um género já existir (mesmo slug ou name), o insert é ignorado.
insert into public.genres (name, slug) values
  ('Ação', 'acao'),
  ('Animação', 'animacao'),
  ('Aventura', 'aventura'),
  ('Comédia', 'comedia'),
  ('Documentário', 'documentario'),
  ('Drama', 'drama'),
  ('Família', 'familia'),
  ('Ficção científica', 'ficcao-cientifica'),
  ('Romance', 'romance'),
  ('Suspense', 'suspense'),
  ('Terror', 'terror')
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 2. PLANOS PREMIUM (PREÇOS REAIS — obrigatório preencher)
-- ----------------------------------------------------------------------------
-- currency: 'AOA' (Kwanza) ou 'USD'
-- duration_days: duração da subscrição
-- features: JSON array de strings
-- is_most_popular: apenas um plano deve ser true
-- sort_order: ordem de exibição (1, 2, 3…)
--
-- EXEMPLO DE FORMA (NÃO USAR ESTOS VALORES SEM confirmar com a Luar Company):
-- insert into public.plans (...) values
--   ('Mensal', '...', <PRECO_REAL>, 'AOA', 30, '["..."]', true, false, 1),
--   ...
--
-- >>> PREENCHER ABAIXO COM OS PLANOS REAIS <<<
-- insert into public.plans
--   (name, description, price, currency, duration_days, features, is_active, is_most_popular, sort_order)
-- values
--   ('NOME_REAL_1', 'DESCRICAO_REAL_1', 0.00, 'AOA', 30, '["Feature 1", "Feature 2"]', true, false, 1),
--   ('NOME_REAL_2', 'DESCRICAO_REAL_2', 0.00, 'AOA', 90, '["Feature 1"]', true, true, 2),
--   ('NOME_REAL_USD', 'DESCRICAO_REAL_USD', 0.00, 'USD', 30, '["Feature 1"]', true, false, 3)
-- on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 3. FILMES (CATÁLOGO REAL — preencher)
-- ----------------------------------------------------------------------------
-- Campos obrigatórios: title, slug
-- access: 'free' | 'premium'
-- status: 'published' | 'draft'  (usar published só para catálogo pronto)
-- is_featured: true no máximo 5 filmes (hero da home)
-- rating: 0–10 (uma casa decimal)
--
-- >>> PREENCHER ABAIXO <<<
-- with m as (
--   insert into public.movies
--     (title, slug, synopsis, release_year, duration_minutes, age_rating,
--      poster_path, backdrop_path, youtube_url, rating, access, status, is_featured)
--   values
--     ('TITULO_REAL', 'slug-real', 'SINOPSE_REAL...', 2024, 120, '16+',
--      'filmes/slug-real/poster.jpg', 'filmes/slug-real/backdrop.jpg',
--      'https://www.youtube.com/watch?v=XXXXXXXXXXX', 8.5, 'free', 'published', true)
--   returning id, slug
-- )
-- select * from m;

-- Ligação filme ↔ géneros (após os inserts de filmes e genres):
-- insert into public.movie_genres (movie_id, genre_id)
-- select m.id, g.id
-- from public.movies m
-- join public.genres g on g.slug in ('acao', 'drama')  -- AJUSTAR
-- where m.slug = 'slug-real'
-- on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 4. SÉRIES / TEMPORADAS / EPISÓDIOS (CATÁLOGO REAL — preencher)
-- ----------------------------------------------------------------------------
-- >>> SÉRIES <<<
-- insert into public.series
--   (title, slug, synopsis, release_year, age_rating,
--    poster_path, backdrop_path, rating, access, status, is_featured)
-- values
--   ('TITULO_REAL', 'slug-real', 'SINOPSE_REAL...', 2023, '16+',
--    'series/slug-real/poster.jpg', 'series/slug-real/backdrop.jpg',
--    8.0, 'premium', 'published', true)
-- on conflict (slug) do nothing;
--
-- >>> TEMPORADAS (usar o id real da série ou subquery) <<<
-- insert into public.seasons (series_id, number, title)
-- select s.id, 1, 'Temporada 1'
-- from public.series s where s.slug = 'slug-real'
-- on conflict (series_id, number) do nothing;
--
-- >>> EPISÓDIOS <<<
-- insert into public.episodes
--   (season_id, number, title, synopsis, duration_minutes, poster_path, youtube_url, access, status)
-- select se.id, 1, 'Título do episódio', 'Sinopse...', 45,
--        'series/slug-real/ep01.jpg', 'https://www.youtube.com/watch?v=XXXXXXXXXXX',
--        'free', 'published'
-- from public.seasons se
-- join public.series s on s.id = se.series_id
-- where s.slug = 'slug-real' and se.number = 1
-- on conflict (season_id, number) do nothing;
--
-- >>> GÉNEROS DA SÉRIE <<<
-- insert into public.series_genres (series_id, genre_id)
-- select s.id, g.id
-- from public.series s
-- join public.genres g on g.slug in ('drama')  -- AJUSTAR
-- where s.slug = 'slug-real'
-- on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 5. AUTORES / LIVROS (CATÁLOGO REAL — preencher)
-- ----------------------------------------------------------------------------
-- format: 'pdf' | 'epub'
-- language: 'pt' | 'en' | ...
-- access: 'free' | 'premium'
--
-- >>> AUTORES <<<
-- insert into public.authors (name, slug, bio, photo_path)
-- values
--   ('NOME_REAL_DO_AUTOR', 'nome-real-do-autor', 'BIO_REAL...', 'autores/nome-real/avatar.jpg')
-- on conflict (slug) do nothing;
--
-- >>> LIVROS <<<
-- insert into public.books
--   (title, slug, synopsis, author_id, cover_path, file_path, format,
--    pages, language, publisher, published_at, rating, access, status, is_featured)
-- select
--   'TITULO_REAL', 'slug-real', 'SINOPSE_REAL...',
--   a.id, 'livros/slug-real/capa.jpg', 'livros/slug-real/livro.pdf', 'pdf',
--   240, 'pt', 'EDITORIAL_REAL', '2024-01-15', 8.5, 'free', 'published', true
-- from public.authors a
-- where a.slug = 'nome-real-do-autor';
--
-- >>> GÉNEROS DO LIVRO <<<
-- insert into public.book_genres (book_id, genre_id)
-- select b.id, g.id
-- from public.books b
-- join public.genres g on g.slug in ('drama')  -- AJUSTAR
-- where b.slug = 'slug-real'
-- on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 6. INFO EMPRESA / PAGAMENTOS (app — ficheiro de config)
-- ----------------------------------------------------------------------------
-- Preencher em: src/lib/company.ts  (mostrado no checkout)
--
--   company.name / supportEmail / phone / address
--   paymentAccounts.AOA  → label, account (IBAN ou nº), holder, note
--   paymentAccounts.USD  → idem, se aplicável
--
-- checkout usa envio de comprovativo + aprovação manual no admin.
-- Contas com "account" vazio ficam ocultas na UI.

-- ----------------------------------------------------------------------------
-- 7. VERIFICAÇÃO RÁPIDA (correr depois do preenchimento)
-- ----------------------------------------------------------------------------
-- select 'genres' t, count(*) from public.genres
-- union all select 'plans', count(*) from public.plans
-- union all select 'movies', count(*) from public.movies
-- union all select 'series', count(*) from public.series
-- union all select 'episodes', count(*) from public.episodes
-- union all select 'authors', count(*) from public.authors
-- union all select 'books', count(*) from public.books;
--
-- select title, slug, status, access, is_featured from public.movies order by created_at;
-- select name, price, currency, duration_days, is_active from public.plans order by sort_order;
