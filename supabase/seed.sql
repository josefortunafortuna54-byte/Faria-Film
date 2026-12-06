-- ============================================================================
-- FARIA FILM — Seed com conteúdo REAL (fornecido pela equipa)
-- ============================================================================
-- Correr NO SUPABASE DEPOIS de schema.sql:
--   SQL Editor → New query → colar este ficheiro → Run
--
-- Fontes:
--   - WhatsApp (Sama) — links YouTube e livros
--   - Cartaz: A virgem princesa Africana…
--   - Livros: d2de8322-….pdf e Fidelino-CompleteBook-….docx
--
-- ANTES DE CORRER — uploads manuais no Supabase Storage:
--   1. Bucket "covers" (público):
--        filmes/a-virgem-princesa-africana/poster.jpg
--        (opional: capas dos outros filmes; sem capa usa thumbnail YouTube)
--   2. Bucket "media" (privado) — ficheiros dos livros:
--        livros/threesome-god-husband-and-wife/livro.pdf
--        livros/god-against-mankind-against-machine/livro.pdf
--   Se ainda não carregaste, mantém os paths e carrega depois — a app
--   mostra fallback sem imagem.
--
-- Re-executar: inserts de filmes/livros usam ON CONFLICT (slug) DO NOTHING.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. GÉNEROS
-- ----------------------------------------------------------------------------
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
  ('Terror', 'terror'),
  ('Religioso', 'religioso'),
  ('Infantil', 'infantil')
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 2. PLANOS PREMIUM (PREÇOS REAIS — pendente de confirmação)
-- ----------------------------------------------------------------------------
-- >>> Preencher quando tiveres os preços oficiais da Luar Company <<<
-- insert into public.plans
--   (name, description, price, currency, duration_days, features, is_active, is_most_popular, sort_order)
-- values
--   ('NOME_REAL_1', 'DESCRICAO_REAL_1', 0.00, 'AOA', 30, '["Feature 1"]', true, false, 1),
--   ('NOME_REAL_2', 'DESCRICAO_REAL_2', 0.00, 'AOA', 90, '["Feature 1"]', true, true, 2),
--   ('NOME_REAL_USD', 'DESCRICAO_REAL_USD', 0.00, 'USD', 30, '["Feature 1"]', true, false, 3)
-- on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 3. FILMES — catálogo real (canal: amor a Jesus e ao proximo / Turma dos bonecos)
-- ----------------------------------------------------------------------------
--poster: URL YouTube thumbnail enquanto não houver capa no bucket "covers".
-- Sinopses baseadas nos dados fornecidos (sem inventar enredos).

insert into public.movies
  (title, slug, synopsis, release_year, duration_minutes, age_rating,
   poster_path, backdrop_path, youtube_url, trailer_url, rating, access, status, is_featured)
values
  (
    'A virgem princesa Africana e o homem mais romântico do mundo',
    'a-virgem-princesa-africana',
    'A virgem princesa Africana e o homem mais romântico do mundo. Disponível com versão de legendas em kimbundu.',
    null, null, null,
    'https://i.ytimg.com/vi/XBH68apaA4k/hqdefault.jpg',
    null,
    'https://www.youtube.com/watch?v=XBH68apaA4k',
    null,
    0, 'free', 'published', true
  ),
  (
    'Top dos mais queridos de semba e Campeonato de oração',
    'top-mais-queridos-semba-campeonato-oracao',
    'Top dos mais queridos de semba e Campeonato de oração (Turma dos bonecos).',
    null, null, null,
    'https://i.ytimg.com/vi/-8dllCqyWnk/hqdefault.jpg',
    null,
    'https://www.youtube.com/watch?v=-8dllCqyWnk',
    null,
    0, 'free', 'published', false
  ),
  (
    'Geração de Oração: A Zungueira Maweza',
    'geracao-oracao-a-zungueira-maweza',
    'Filme Geração de Oração «A Zungueira Maweza» (Turma dos bonecos — as bonequinhas da escola 4).',
    null, null, null,
    'https://i.ytimg.com/vi/918IEB-QCkw/hqdefault.jpg',
    null,
    'https://www.youtube.com/watch?v=918IEB-QCkw',
    null,
    0, 'free', 'published', false
  ),
  (
    'Romance na sanzala',
    'romance-na-sanzala',
    'Filme em kimbundu «Romance na sanzala» (Turma dos bonecos, MC Boneco, Brinquedo Yetu).',
    null, null, null,
    'https://i.ytimg.com/vi/5g3eBQl99vc/hqdefault.jpg',
    null,
    'https://www.youtube.com/watch?v=5g3eBQl99vc',
    'https://www.youtube.com/watch?v=F6ZkmX8LsQU',
    0, 'free', 'published', false
  ),
  (
    'Filme Angola (Completo)',
    'filme-angola-completo',
    'Filme Angola completo — Turma dos bonecos.',
    null, null, null,
    'https://i.ytimg.com/vi/8uyprZeRsG0/hqdefault.jpg',
    null,
    'https://www.youtube.com/watch?v=8uyprZeRsG0',
    null,
    0, 'free', 'published', false
  ),
  (
    'Somos todos crianças para sempre',
    'somos-todos-criancas-para-sempre',
    'Filme «Somos todos crianças para sempre» (Turma dos bonecos / mona ya yesu).',
    null, null, null,
    'https://i.ytimg.com/vi/Arp3YIcOJGk/hqdefault.jpg',
    null,
    'https://www.youtube.com/watch?v=Arp3YIcOJGk',
    'https://www.youtube.com/watch?v=w_3MPvWjRH8',
    0, 'free', 'published', false
  )
on conflict (slug) do nothing;

-- Trailers (os inserts acima usam ON CONFLICT DO NOTHING — atualiza filmes já existentes)
update public.movies
set trailer_url = 'https://www.youtube.com/watch?v=F6ZkmX8LsQU'
where slug = 'romance-na-sanzala'
  and trailer_url is distinct from 'https://www.youtube.com/watch?v=F6ZkmX8LsQU';

update public.movies
set trailer_url = 'https://www.youtube.com/watch?v=w_3MPvWjRH8'
where slug = 'somos-todos-criancas-para-sempre'
  and trailer_url is distinct from 'https://www.youtube.com/watch?v=w_3MPvWjRH8';

-- Géneros dos filmes
insert into public.movie_genres (movie_id, genre_id)
select m.id, g.id
from public.movies m
join public.genres g on g.slug in ('romance', 'drama')
where m.slug = 'a-virgem-princesa-africana'
on conflict do nothing;

insert into public.movie_genres (movie_id, genre_id)
select m.id, g.id
from public.movies m
join public.genres g on g.slug in ('comedia', 'religioso')
where m.slug in (
  'top-mais-queridos-semba-campeonato-oracao',
  'geracao-oracao-a-zungueira-maweza',
  'filme-angola-completo',
  'somos-todos-criancas-para-sempre'
)
on conflict do nothing;

insert into public.movie_genres (movie_id, genre_id)
select m.id, g.id
from public.movies m
join public.genres g on g.slug in ('romance', 'drama')
where m.slug = 'romance-na-sanzala'
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 4. SÉRIES / TEMPORADAS / EPISÓDIOS (ainda sem dados reais)
-- ----------------------------------------------------------------------------
-- insert into public.series (title, slug, synopsis, ...) values (...) on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- 5. AUTORES / LIVROS — catálogo real
-- ----------------------------------------------------------------------------

insert into public.authors (name, slug, bio, photo_path)
values
  (
    'Faria F. Valdemir',
    'faria-f-valdemir',
    'Autor de obras sobre relacionamentos, oração familiar e fé. Obras bilingues (inglês e português).',
    null
  ),
  (
    'Yeshua Nzambi',
    'yeshua-nzambi',
    'Co-autor de «Threesome: God, Husband, and Wife».',
    null
  ),
  (
    'A.D.I. Books',
    'adi-books',
    'Editora/autor de «God Against Mankind Against Machine» (Mungu Dhidi Ya Wanadamu / God on Trial). Obras em inglês e suaíli, com foco em fé e tecnologia.',
    null
  )
on conflict (slug) do nothing;

insert into public.books
  (title, slug, synopsis, author_id, cover_path, file_path, format,
   pages, language, publisher, published_at, rating, access, status, is_featured)
select
  'Threesome: God, Husband, and Wife — Love Over Career and Money',
  'threesome-god-husband-and-wife',
  'O livro aborda relacionamentos entre casais e conselhos para uma vida de oração no lar, incluindo orações e uma história de romance. Bilingue: português e inglês. (Também referido como «Threesome: God Wife and Husband».)',
  a.id,
  null,
  'livros/threesome-god-husband-and-wife/livro.pdf',
  'pdf',
  null,
  'pt',
  null,
  '2025-01-01',
  0,
  'free',
  'published',
  true
from public.authors a
where a.slug = 'faria-f-valdemir'
on conflict (slug) do nothing;

-- Co-autor (ligação secundária: usar o autor principal acima; remover se preferires um só)
-- Nota: schema guarda um author_id — ficamos com Faria F. Valdemir como principal.

insert into public.books
  (title, slug, synopsis, author_id, cover_path, file_path, format,
   pages, language, publisher, published_at, rating, access, status, is_featured)
select
  'God Against Mankind Against Machine (Mungu Dhidi Ya Wanadamu / God on Trial)',
  'god-against-mankind-against-machine',
  'Contraste causa-efeito entre tecnologia e a fé em Jesus, e o equilíbrio de poderes. Títulos alternativos: Mungu Dhidi Ya Wanadamu, God on Trial. Disponível em inglês e suaíli. Conteúdo: Deus vs humano vs máquina, IA vs Deus, sociedade e fé.',
  a.id,
  null,
  'livros/god-against-mankind-against-machine/livro.pdf',
  'pdf',
  121,
  'en',
  null,
  null,
  0,
  'free',
  'published',
  true
from public.authors a
where a.slug = 'adi-books'
on conflict (slug) do nothing;

-- Géneros dos livros
insert into public.book_genres (book_id, genre_id)
select b.id, g.id
from public.books b
join public.genres g on g.slug in ('religioso', 'romance')
where b.slug = 'threesome-god-husband-and-wife'
on conflict do nothing;

insert into public.book_genres (book_id, genre_id)
select b.id, g.id
from public.books b
join public.genres g on g.slug in ('religioso', 'ficcao-cientifica')
where b.slug = 'god-against-mankind-against-machine'
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 6. INFO EMPRESA / PAGAMENTOS (app — ficheiro de config)
-- ----------------------------------------------------------------------------
-- Preencher em: src/lib/company.ts  (mostrado no checkout)
-- Contas com "account" vazio ficam ocultas na UI.

-- ----------------------------------------------------------------------------
-- 7. VERIFICAÇÃO RÁPIDA
-- ----------------------------------------------------------------------------
-- select 'genres' t, count(*) from public.genres
-- union all select 'plans', count(*) from public.plans
-- union all select 'movies', count(*) from public.movies
-- union all select 'authors', count(*) from public.authors
-- union all select 'books', count(*) from public.books;
--
-- select title, slug, status, access, is_featured, youtube_url from public.movies order by created_at;
-- select title, slug, status, file_path from public.books order by created_at;
