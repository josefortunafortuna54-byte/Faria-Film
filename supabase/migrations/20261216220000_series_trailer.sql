-- Trailer nas séries: o utilizador submete apenas o trailer; o conteúdo
-- completo é publicado pelo admin. Idempotente.
alter table public.series add column if not exists trailer_url text;
