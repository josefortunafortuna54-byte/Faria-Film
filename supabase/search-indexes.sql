-- ----------------------------------------------------------------------------
-- ÍNDICES DE PESQUISA (pg_trgm) — aplicar na BD existente
-- ----------------------------------------------------------------------------
-- Os índices GIN com gin_trgm_ops aceleram as consultas
-- `ilike '%…%'` usadas pelo motor de busca (título e sinopse).
--
-- Como aplicar:
--   1. Supabase Dashboard → SQL Editor → colar e executar este ficheiro, ou
--   2. `supabase db push` (se este ficheiro estiver em supabase/migrations/).
--
-- É idempotente: pode ser executado mais de uma vez.
-- ----------------------------------------------------------------------------

create extension if not exists pg_trgm;

create index if not exists idx_movies_title_trgm on public.movies using gin (title gin_trgm_ops);
create index if not exists idx_movies_synopsis_trgm on public.movies using gin (synopsis gin_trgm_ops);
create index if not exists idx_series_title_trgm on public.series using gin (title gin_trgm_ops);
create index if not exists idx_series_synopsis_trgm on public.series using gin (synopsis gin_trgm_ops);
create index if not exists idx_books_title_trgm on public.books using gin (title gin_trgm_ops);
create index if not exists idx_books_synopsis_trgm on public.books using gin (synopsis gin_trgm_ops);
