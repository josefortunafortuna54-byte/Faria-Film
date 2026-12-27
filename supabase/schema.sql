-- ============================================================================
-- CINEBOOKTUNNEL — Schema Supabase (PostgreSQL)
-- Executar no SQL Editor do Supabase (project → SQL Editor → New query → Run)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- EXTENSÕES
-- ----------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- FUNÇÕES AUXILIARES
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role text not null default 'user' check (role in ('admin', 'user')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Retorna true se o utilizador autenticado é o administrador principal.
-- SECURITY DEFINER para evitar recursão de RLS em profiles.
-- Criada depois da tabela profiles (em bancos novos a referência tem de existir).
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Criação automática do perfil no registo
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Impede que um utilizador promova a si próprio a admin.
-- Service role (auth.uid() nulo / JWT role service_role) é permitido para o
-- painel admin poder alterar papéis através do client admin.
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role <> old.role
     and coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and not public.is_admin() then
    raise exception 'Sem permissão para alterar funções';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- Políticas profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- Insert próprio: nunca permite inserir com role admin (anti-escalation).
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (id = auth.uid() and role = 'user');

-- ----------------------------------------------------------------------------
-- GENRES
-- ----------------------------------------------------------------------------
create table if not exists public.genres (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

alter table public.genres enable row level security;

drop policy if exists "genres_public_read" on public.genres;
create policy "genres_public_read"
  on public.genres for select
  using (true);

drop policy if exists "genres_admin_write" on public.genres;
create policy "genres_admin_write"
  on public.genres for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- MOVIES
-- ----------------------------------------------------------------------------
create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  synopsis text,
  release_year int check (release_year between 1900 and 2100),
  duration_minutes int check (duration_minutes > 0),
  age_rating text,
  poster_path text,
  backdrop_path text,
  youtube_url text,
  trailer_url text,
  video_path text,
  rating numeric(2, 1) not null default 0 check (rating between 0 and 10),
  access text not null default 'free' check (access in ('free', 'premium')),
  status text not null default 'draft' check (status in ('published', 'draft')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migração para bases de dados já criadas sem a coluna de trailer.
alter table public.movies add column if not exists trailer_url text;

-- Migração: conteúdo completo como ficheiro no bucket `media` (não YouTube).
alter table public.movies add column if not exists video_path text;

-- Migração: tipo de conteúdo — longa (film), documentário, curta-metragem.
alter table public.movies add column if not exists kind text not null default 'film';

do $$
begin
  alter table public.movies
    add constraint movies_kind_check check (kind in ('film', 'documentary', 'short'));
exception
  when duplicate_object then null;
end $$;

alter table public.movies enable row level security;

drop trigger if exists movies_set_updated_at on public.movies;
create trigger movies_set_updated_at
  before update on public.movies
  for each row execute function public.set_updated_at();

drop policy if exists "movies_public_read" on public.movies;
create policy "movies_public_read"
  on public.movies for select
  using (status = 'published' or public.is_admin());

drop policy if exists "movies_admin_write" on public.movies;
create policy "movies_admin_write"
  on public.movies for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- SERIES / SEASONS / EPISODES
-- ----------------------------------------------------------------------------
create table if not exists public.series (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  synopsis text,
  release_year int check (release_year between 1900 and 2100),
  age_rating text,
  poster_path text,
  backdrop_path text,
  trailer_url text,
  rating numeric(2, 1) not null default 0 check (rating between 0 and 10),
  access text not null default 'free' check (access in ('free', 'premium')),
  status text not null default 'draft' check (status in ('published', 'draft')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migração para bases de dados já criadas sem a coluna de trailer.
alter table public.series add column if not exists trailer_url text;

alter table public.series enable row level security;

drop trigger if exists series_set_updated_at on public.series;
create trigger series_set_updated_at
  before update on public.series
  for each row execute function public.set_updated_at();

drop policy if exists "series_public_read" on public.series;
create policy "series_public_read"
  on public.series for select
  using (status = 'published' or public.is_admin());

drop policy if exists "series_admin_write" on public.series;
create policy "series_admin_write"
  on public.series for all
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references public.series (id) on delete cascade,
  number int not null check (number > 0),
  title text,
  created_at timestamptz not null default now(),
  unique (series_id, number)
);

alter table public.seasons enable row level security;

drop policy if exists "seasons_public_read" on public.seasons;
create policy "seasons_public_read"
  on public.seasons for select
  using (
    exists (
      select 1 from public.series s
      where s.id = series_id and (s.status = 'published' or public.is_admin())
    )
  );

drop policy if exists "seasons_admin_write" on public.seasons;
create policy "seasons_admin_write"
  on public.seasons for all
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  number int not null check (number > 0),
  title text not null,
  synopsis text,
  duration_minutes int check (duration_minutes > 0),
  poster_path text,
  youtube_url text,
  video_path text,
  access text not null default 'free' check (access in ('free', 'premium')),
  status text not null default 'draft' check (status in ('published', 'draft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (season_id, number)
);

-- Migração: episódio como ficheiro no bucket `media` (não YouTube).
alter table public.episodes add column if not exists video_path text;

alter table public.episodes enable row level security;

drop trigger if exists episodes_set_updated_at on public.episodes;
create trigger episodes_set_updated_at
  before update on public.episodes
  for each row execute function public.set_updated_at();

drop policy if exists "episodes_public_read" on public.episodes;
create policy "episodes_public_read"
  on public.episodes for select
  using (
    status = 'published' and exists (
      select 1
      from public.seasons se
      join public.series s on s.id = se.series_id
      where se.id = season_id and (s.status = 'published' or public.is_admin())
    )
    or public.is_admin()
  );

drop policy if exists "episodes_admin_write" on public.episodes;
create policy "episodes_admin_write"
  on public.episodes for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- AUTHORS / BOOKS
-- ----------------------------------------------------------------------------
create table if not exists public.authors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  bio text,
  photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.authors enable row level security;

drop trigger if exists authors_set_updated_at on public.authors;
create trigger authors_set_updated_at
  before update on public.authors
  for each row execute function public.set_updated_at();

drop policy if exists "authors_public_read" on public.authors;
create policy "authors_public_read"
  on public.authors for select
  using (true);

drop policy if exists "authors_admin_write" on public.authors;
create policy "authors_admin_write"
  on public.authors for all
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  synopsis text,
  author_id uuid references public.authors (id) on delete set null,
  cover_path text,
  file_path text,
  format text not null default 'pdf' check (format in ('pdf', 'epub')),
  pages int check (pages > 0),
  language text default 'pt',
  publisher text,
  published_at date,
  rating numeric(2, 1) not null default 0 check (rating between 0 and 10),
  access text not null default 'free' check (access in ('free', 'premium')),
  status text not null default 'draft' check (status in ('published', 'draft')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.books enable row level security;

drop trigger if exists books_set_updated_at on public.books;
create trigger books_set_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

drop policy if exists "books_public_read" on public.books;
create policy "books_public_read"
  on public.books for select
  using (status = 'published' or public.is_admin());

drop policy if exists "books_admin_write" on public.books;
create policy "books_admin_write"
  on public.books for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- GÉNEROS POR TÍTULO
-- ----------------------------------------------------------------------------
create table if not exists public.movie_genres (
  movie_id uuid not null references public.movies (id) on delete cascade,
  genre_id uuid not null references public.genres (id) on delete cascade,
  primary key (movie_id, genre_id)
);

create table if not exists public.series_genres (
  series_id uuid not null references public.series (id) on delete cascade,
  genre_id uuid not null references public.genres (id) on delete cascade,
  primary key (series_id, genre_id)
);

create table if not exists public.book_genres (
  book_id uuid not null references public.books (id) on delete cascade,
  genre_id uuid not null references public.genres (id) on delete cascade,
  primary key (book_id, genre_id)
);

alter table public.movie_genres enable row level security;
alter table public.series_genres enable row level security;
alter table public.book_genres enable row level security;

drop policy if exists "movie_genres_read" on public.movie_genres;
create policy "movie_genres_read" on public.movie_genres for select using (true);
drop policy if exists "movie_genres_admin_write" on public.movie_genres;
create policy "movie_genres_admin_write" on public.movie_genres for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "series_genres_read" on public.series_genres;
create policy "series_genres_read" on public.series_genres for select using (true);
drop policy if exists "series_genres_admin_write" on public.series_genres;
create policy "series_genres_admin_write" on public.series_genres for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "book_genres_read" on public.book_genres;
create policy "book_genres_read" on public.book_genres for select using (true);
drop policy if exists "book_genres_admin_write" on public.book_genres;
create policy "book_genres_admin_write" on public.book_genres for all
  using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- FAVORITOS
-- ----------------------------------------------------------------------------
create table if not exists public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('movie', 'series', 'book')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

alter table public.favorites enable row level security;

drop policy if exists "favorites_own_all" on public.favorites;
create policy "favorites_own_all"
  on public.favorites for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- HISTÓRICO DE VISUALIZAÇÃO
-- ----------------------------------------------------------------------------
create table if not exists public.watch_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  content_type text not null check (content_type in ('movie', 'episode')),
  content_id uuid not null,
  progress_seconds int not null default 0 check (progress_seconds >= 0),
  duration_seconds int not null default 0 check (duration_seconds >= 0),
  title_snapshot text,
  image_snapshot text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, content_type, content_id)
);

alter table public.watch_history enable row level security;

drop trigger if exists watch_history_set_updated_at on public.watch_history;
create trigger watch_history_set_updated_at
  before update on public.watch_history
  for each row execute function public.set_updated_at();

drop policy if exists "watch_history_own_all" on public.watch_history;
create policy "watch_history_own_all"
  on public.watch_history for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- PROGRESSO DE LEITURA
-- ----------------------------------------------------------------------------
create table if not exists public.reading_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  progress numeric(5, 2) not null default 0 check (progress between 0 and 100),
  location jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, book_id)
);

alter table public.reading_progress enable row level security;

drop trigger if exists reading_progress_set_updated_at on public.reading_progress;
create trigger reading_progress_set_updated_at
  before update on public.reading_progress
  for each row execute function public.set_updated_at();

drop policy if exists "reading_progress_own_all" on public.reading_progress;
create policy "reading_progress_own_all"
  on public.reading_progress for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- PLANOS / SUBSCRIÇÕES / COMPROVATIVOS
-- ----------------------------------------------------------------------------
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(12, 2) not null check (price >= 0),
  currency text not null default 'AOA' check (currency in ('AOA', 'USD')),
  duration_days int not null default 30 check (duration_days > 0),
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  is_most_popular boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.plans enable row level security;

drop trigger if exists plans_set_updated_at on public.plans;
create trigger plans_set_updated_at
  before update on public.plans
  for each row execute function public.set_updated_at();

drop policy if exists "plans_active_read" on public.plans;
create policy "plans_active_read"
  on public.plans for select
  using (is_active or public.is_admin());

drop policy if exists "plans_admin_write" on public.plans;
create policy "plans_admin_write"
  on public.plans for all
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'expired', 'rejected', 'cancelled')),
  starts_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

-- Retorna true se o utilizador tem subscrição ativa e não expirada.
-- Criada depois da tabela subscriptions (em bancos novos a referência tem de existir).
create or replace function public.is_premium()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from subscriptions
    where user_id = auth.uid()
      and status = 'active'
      and expires_at > now()
  );
$$;

drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

drop policy if exists "subscriptions_select_own_or_admin" on public.subscriptions;
create policy "subscriptions_select_own_or_admin"
  on public.subscriptions for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "subscriptions_insert_own_pending" on public.subscriptions;
create policy "subscriptions_insert_own_pending"
  on public.subscriptions for insert
  with check (user_id = auth.uid() and status = 'pending');

drop policy if exists "subscriptions_admin_write" on public.subscriptions;
create policy "subscriptions_admin_write"
  on public.subscriptions for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "subscriptions_admin_delete" on public.subscriptions;
create policy "subscriptions_admin_delete"
  on public.subscriptions for delete
  using (public.is_admin());

create table if not exists public.payment_proofs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete restrict,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null check (currency in ('AOA', 'USD')),
  method text not null default 'transfer',
  reference text,
  file_path text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.payment_proofs enable row level security;

drop trigger if exists payment_proofs_set_updated_at on public.payment_proofs;
create trigger payment_proofs_set_updated_at
  before update on public.payment_proofs
  for each row execute function public.set_updated_at();

drop policy if exists "payment_proofs_select_own_or_admin" on public.payment_proofs;
create policy "payment_proofs_select_own_or_admin"
  on public.payment_proofs for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "payment_proofs_insert_own" on public.payment_proofs;
create policy "payment_proofs_insert_own"
  on public.payment_proofs for insert
  with check (user_id = auth.uid() and status = 'pending');

drop policy if exists "payment_proofs_admin_update" on public.payment_proofs;
create policy "payment_proofs_admin_update"
  on public.payment_proofs for update
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- PAGAMENTOS ONLINE (PayPal / Multicaixa Express via ProxyPay OPG)
-- Apenas o service role escreve (webhooks/round-trips); utilizadores apenas leem.
-- ----------------------------------------------------------------------------
create table if not exists public.online_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete restrict,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  provider text not null check (provider in ('paypal', 'multicaixa', 'stripe')),
  provider_ref text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null check (currency in ('AOA', 'USD')),
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'failed', 'expired')),
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_ref)
);

alter table public.online_payments enable row level security;

drop trigger if exists online_payments_set_updated_at on public.online_payments;
create trigger online_payments_set_updated_at
  before update on public.online_payments
  for each row execute function public.set_updated_at();

drop policy if exists "online_payments_select_own_or_admin" on public.online_payments;
create policy "online_payments_select_own_or_admin"
  on public.online_payments for select
  using (user_id = auth.uid() or public.is_admin());

create index if not exists online_payments_user_id_idx
  on public.online_payments (user_id, created_at desc);

create index if not exists online_payments_subscription_id_idx
  on public.online_payments (subscription_id);

-- ----------------------------------------------------------------------------
-- SUBMISSÕES DE CONTEÚDO (utilizadores enviam, admin aprova/rejeita)
-- ----------------------------------------------------------------------------
create table if not exists public.content_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  content_type text not null
    check (content_type in ('movie', 'series', 'book', 'author')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  review_note text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.content_submissions enable row level security;

drop trigger if exists content_submissions_set_updated_at on public.content_submissions;
create trigger content_submissions_set_updated_at
  before update on public.content_submissions
  for each row execute function public.set_updated_at();

-- O utilizador vê as suas; o admin vê todas.
drop policy if exists "content_submissions_select_own_or_admin" on public.content_submissions;
create policy "content_submissions_select_own_or_admin"
  on public.content_submissions for select
  using (user_id = auth.uid() or public.is_admin());

-- Só é possível criar como pendente e sempre no próprio nome.
drop policy if exists "content_submissions_insert_own_pending" on public.content_submissions;
create policy "content_submissions_insert_own_pending"
  on public.content_submissions for insert
  with check (user_id = auth.uid() and status = 'pending');

-- Aprovar/rejeitar é exclusivo do admin.
drop policy if exists "content_submissions_admin_update" on public.content_submissions;
create policy "content_submissions_admin_update"
  on public.content_submissions for update
  using (public.is_admin())
  with check (public.is_admin());

-- Retirar (o próprio, enquanto não aprovada) ou apagar (admin).
drop policy if exists "content_submissions_delete" on public.content_submissions;
create policy "content_submissions_delete"
  on public.content_submissions for delete
  using (
    public.is_admin()
    or (user_id = auth.uid() and status in ('pending', 'rejected'))
  );

-- ----------------------------------------------------------------------------
-- ÍNDICES
-- ----------------------------------------------------------------------------
create index if not exists idx_movies_status_featured on public.movies (status, is_featured);
create index if not exists idx_movies_access on public.movies (access);
create index if not exists idx_movies_kind on public.movies (kind);
create index if not exists idx_series_status_featured on public.series (status, is_featured);
create index if not exists idx_series_access on public.series (access);
create index if not exists idx_seasons_series on public.seasons (series_id);
create index if not exists idx_episodes_season on public.episodes (season_id);
create index if not exists idx_books_status_featured on public.books (status, is_featured);
create index if not exists idx_books_author on public.books (author_id);
create index if not exists idx_subscriptions_user on public.subscriptions (user_id, status);
create index if not exists idx_payment_proofs_status on public.payment_proofs (status);
create index if not exists idx_content_submissions_status on public.content_submissions (status, created_at desc);
create index if not exists idx_content_submissions_user on public.content_submissions (user_id, created_at desc);
create index if not exists idx_watch_history_user on public.watch_history (user_id, updated_at desc);
create index if not exists idx_reading_progress_user on public.reading_progress (user_id, updated_at desc);

-- Pesquisa textual: acelera `ilike '%…%'` (título/sinopse) usada no motor de busca.
create extension if not exists pg_trgm;
create index if not exists idx_movies_title_trgm on public.movies using gin (title gin_trgm_ops);
create index if not exists idx_movies_synopsis_trgm on public.movies using gin (synopsis gin_trgm_ops);
create index if not exists idx_series_title_trgm on public.series using gin (title gin_trgm_ops);
create index if not exists idx_series_synopsis_trgm on public.series using gin (synopsis gin_trgm_ops);
create index if not exists idx_books_title_trgm on public.books using gin (title gin_trgm_ops);
create index if not exists idx_books_synopsis_trgm on public.books using gin (synopsis gin_trgm_ops);

-- ----------------------------------------------------------------------------
-- BUCKETS DE STORAGE
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('covers', 'covers', true),
  ('media', 'media', false),
  ('proofs', 'proofs', false),
  ('submissions', 'submissions', true)
on conflict (id) do nothing;

-- Capas: leitura pública, escrita apenas admin
drop policy if exists "covers_public_read" on storage.objects;
create policy "covers_public_read"
  on storage.objects for select
  using (bucket_id = 'covers');

drop policy if exists "covers_admin_insert" on storage.objects;
create policy "covers_admin_insert"
  on storage.objects for insert
  with check (bucket_id = 'covers' and public.is_admin());

drop policy if exists "covers_admin_update" on storage.objects;
create policy "covers_admin_update"
  on storage.objects for update
  using (bucket_id = 'covers' and public.is_admin());

drop policy if exists "covers_admin_delete" on storage.objects;
create policy "covers_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'covers' and public.is_admin());

-- Ficheiros de média (livros PDF/EPUB): leitura assinada pela app, escrita admin
drop policy if exists "media_admin_insert" on storage.objects;
create policy "media_admin_insert"
  on storage.objects for insert
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media_admin_update" on storage.objects;
create policy "media_admin_update"
  on storage.objects for update
  using (bucket_id = 'media' and public.is_admin());

drop policy if exists "media_admin_delete" on storage.objects;
create policy "media_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'media' and public.is_admin());

-- Comprovativos: cada um vê a sua pasta, admin vê tudo
drop policy if exists "proofs_insert_own" on storage.objects;
create policy "proofs_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "proofs_select_own_or_admin" on storage.objects;
create policy "proofs_select_own_or_admin"
  on storage.objects for select
  using (
    bucket_id = 'proofs'
    and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin())
  );

drop policy if exists "proofs_admin_delete" on storage.objects;
create policy "proofs_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'proofs' and public.is_admin());

-- Submissões de conteúdo: leitura pública (pré-visualização), escrita apenas
-- na pasta do próprio utilizador, apagar pelo dono ou admin.
drop policy if exists "submissions_public_read" on storage.objects;
create policy "submissions_public_read"
  on storage.objects for select
  using (bucket_id = 'submissions');

drop policy if exists "submissions_insert_own" on storage.objects;
create policy "submissions_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'submissions'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "submissions_delete_own_or_admin" on storage.objects;
create policy "submissions_delete_own_or_admin"
  on storage.objects for delete
  using (
    bucket_id = 'submissions'
    and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin())
  );

-- ----------------------------------------------------------------------------
-- PRIVILÉGIOS (GRANTs)
-- Em projetos novos as roles do API podem não ter acesso às tabelas criadas
-- ("permission denied for table ..."). Garante os acesso e aplica-os também
-- a tabelas criadas no futuro.
-- ----------------------------------------------------------------------------
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('grant usage on schema public to %I', r);
      execute format('grant all on all tables in schema public to %I', r);
      execute format('grant all on all sequences in schema public to %I', r);
      execute format('grant execute on all functions in schema public to %I', r);
      execute format('alter default privileges in schema public grant all on tables to %I', r);
      execute format('alter default privileges in schema public grant all on sequences to %I', r);
      execute format('alter default privileges in schema public grant execute on functions to %I', r);
    end if;
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- NOTA: tornar-te ADMIN
-- 1. Cria a tua conta na app (ou em Authentication → Users → Add user).
-- 2. Corre:
--    update public.profiles
--    set role = 'admin'
--    where id = (select id from auth.users where email = 'O_TEU_EMAIL@exemplo.com');
-- ----------------------------------------------------------------------------
