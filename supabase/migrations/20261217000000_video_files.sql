-- Conteúdo completo como ficheiro no bucket `media` (não YouTube).
-- Filmes e episódios passam a ter `video_path`; `youtube_url` fica como
-- fallback. Idempotente.
alter table public.movies add column if not exists video_path text;
alter table public.episodes add column if not exists video_path text;
