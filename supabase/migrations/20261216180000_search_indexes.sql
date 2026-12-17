-- Índices de pesquisa pg_trgm para ilike '%…%' (título e sinopse). Idempotente.
create extension if not exists pg_trgm;

create index if not exists idx_movies_title_trgm on public.movies using gin (title gin_trgm_ops);
create index if not exists idx_movies_synopsis_trgm on public.movies using gin (synopsis gin_trgm_ops);
create index if not exists idx_series_title_trgm on public.series using gin (title gin_trgm_ops);
create index if not exists idx_series_synopsis_trgm on public.series using gin (synopsis gin_trgm_ops);
create index if not exists idx_books_title_trgm on public.books using gin (title gin_trgm_ops);
create index if not exists idx_books_synopsis_trgm on public.books using gin (synopsis gin_trgm_ops);
