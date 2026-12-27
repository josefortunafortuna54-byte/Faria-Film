-- ============================================================================
-- CINEBOOKTUNNEL — Seed com conteúdo REAL (conversa WhatsApp "Fidel Vado")
-- ============================================================================
-- Correr NO SUPABASE DEPOIS de schema.sql:
--   SQL Editor → New query → colar este ficheiro → Run
--
-- INVENTÁRIO (tudo da conversa — sem repetições):
--   Filmes ......... 8 (6 já existentes + 2 novos)  ·  4 trailers associados
--   Livros ......... 13 (livros 1–11 + 12 Polyglots + 13 40 Days — 10/12/2026)
--   Autores ........ 3  ·  Géneros ... 13
--   Contactos ...... preenchidos em src/lib/company.ts (telefone, email, PayPal)
--   Capas .......... 3 + logótipo  ·  Ficheiros de livros ... 11
--
-- ANTES DE CORRER — uploads manuais no Supabase Storage
-- (os ficheiros já estão preparados em supabase/storage/ com os paths abaixo):
--   1. Bucket "covers" (público) ← supabase/storage/covers/**
--        filmes/a-virgem-princesa-africana/poster.jpg      (cartaz PT)
--        filmes/a-virgem-princesa-africana/backdrop.jpg    (cartaz EN)
--        livros/threesome-god-husband-and-wife/cover.jpg   (capa «Relacionamento a três»)
--        marca/angola-mbanza-congo-filmes.jpg              (logótipo — sem tabela, guardar)
--   2. Bucket "media" (privado) ← supabase/storage/media/**
--        livros/<slug>/livro.pdf  para os 7 livros com PDF
--        livros/<slug>/livro-original.docx  para os 4 livros em DOCX
--        pendente/video_1456.mp4  (vídeo enviado na conversa, por identificar)
--
--   LIVROS SÓ EM DOCX (file_path = null até converterem para PDF):
--     threesome-god-husband-and-wife · fixing-women · wedding-day-of-the-most-romantic-man
--     (last-virgin-of-the-world já tem DOCX + PDF — file_path aponta ao PDF)
--     → converter DOCX → PDF, carregar para media/livros/<slug>/livro.pdf e
--       repor file_path neste ficheiro.
--
--   NÃO É CONTEÚDO DO SITE (arquivo FilmesConteudo):
--     imagens/001_image.jpg (captura de WhatsApp)
--     imagens/002_image.jpg (comprovativo Multicaixa — apagado a 21/12/2026)
--     imagens/005_image.jpg (logótipo Angola Mbanza Congo Films, com marca de água)
--
--   CARTAZ real do "A virgem princesa Africana" = imagens/003_image.jpg (1066×1600)
--     → covers/filmes/a-virgem-princesa-africana/poster.jpg e backdrop.jpg
--       (a 18/12 foram carregados por engano 001/002 = screenshot + comprovativo;
--        corrigido a 21/12/2026 com 003_image.jpg, local + remoto)
--
-- Re-executar: inserts usam ON CONFLICT (slug) DO NOTHING e os updates são
-- idempotentes (WHERE ... IS DISTINCT FROM / NOT LIKE) — nunca duplica.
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
  ('Teatro', 'teatro'),
  ('Terror', 'terror'),
  ('Religioso', 'religioso'),
  ('Infantil', 'infantil')
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 2. PLANOS PREMIUM (exemplos editáveis — substituir pelos preços oficiais)
-- ----------------------------------------------------------------------------
-- Editar depois em: admin → Planos. Idempotente: só insere se o nome não existir.

insert into public.plans
  (name, description, price, currency, duration_days, features, is_active, is_most_popular, sort_order)
select 'Vez única', 'Acesso total por 24 horas — para quem vai ver uma só vez.', 1500.00, 'AOA', 1,
       '["Acesso total a filmes e livros por 24 horas", "Sem compromisso — paga só o que usa"]'::jsonb,
       true, false, 0
where not exists (select 1 from public.plans where name = 'Vez única' and currency = 'AOA');

insert into public.plans
  (name, description, price, currency, duration_days, features, is_active, is_most_popular, sort_order)
select 'Mensal', 'Acesso premium durante 30 dias.', 5000.00, 'AOA', 30,
       '["Catálogo completo de filmes e livros", "Leitura sem limites", "Sem interrupções"]'::jsonb,
       true, false, 1
where not exists (select 1 from public.plans where name = 'Mensal' and currency = 'AOA');

insert into public.plans
  (name, description, price, currency, duration_days, features, is_active, is_most_popular, sort_order)
select 'Trimestral', 'Acesso premium durante 90 dias. Poupa mais.', 12000.00, 'AOA', 90,
       '["Catálogo completo de filmes e livros", "Leitura sem limites", "Melhor preço por mês"]'::jsonb,
       true, true, 2
where not exists (select 1 from public.plans where name = 'Trimestral' and currency = 'AOA');

insert into public.plans
  (name, description, price, currency, duration_days, features, is_active, is_most_popular, sort_order)
select 'Mensal (USD)', 'Acesso premium durante 30 dias.', 5.00, 'USD', 30,
       '["Catálogo completo de filmes e livros", "Leitura sem limites", "Sem interrupções"]'::jsonb,
       true, false, 3
where not exists (select 1 from public.plans where name = 'Mensal (USD)' and currency = 'USD');


-- ----------------------------------------------------------------------------
-- 3. FILMES — catálogo real (canal: amor a Jesus e ao proximo / Turma dos bonecos)
-- ----------------------------------------------------------------------------
-- posters: capas próprias no bucket "covers" (migradas de i.ytimg.com a 21/12/2026).
-- títulos confirmados nos títulos reais dos vídeos (YouTube oEmbed).

insert into public.movies
  (title, slug, synopsis, release_year, duration_minutes, age_rating,
   poster_path, backdrop_path, youtube_url, trailer_url, rating, access, status, is_featured)
values
  (
    'A virgem princesa Africana e o homem mais romântico do mundo',
    'a-virgem-princesa-africana',
    'A virgem princesa Africana e o homem mais romântico do mundo. Inspirado na história bíblica da Rainha Ester, o filme acompanha a Princesa Osanda, que deixa o conforto e a proteção do seu reino para vivenciar a vida no mundo exterior. Na sua jornada chega a uma cidade agitada, onde cruza o caminho de um homem conhecido como o mais romântico do mundo. Baseado no livro «O Casamento do Homem Mais Romântico que Já Existiu e a Princesa Bantu Africana e o Camponês». Estrelando Valdemiro de Faria, Tiago Costa, Sara Valente e muitos outros. Disponível com legendas em kimbundu. EN: The virgin African princess and the most romantic man in the world — synopsis in the English version of the film.',
    null, null, null,
    'filmes/a-virgem-princesa-africana/poster.jpg',
    'filmes/a-virgem-princesa-africana/backdrop.jpg',
    'https://www.youtube.com/watch?v=XBH68apaA4k',
    'https://www.youtube.com/watch?v=PuQt-dOqD00',
    0, 'premium', 'published', true
  ),
  (
    'Top dos mais queridos de semba e Campeonato de oração',
    'top-mais-queridos-semba-campeonato-oracao',
    'Top dos mais queridos de semba e Campeonato de oração (Turma dos bonecos).',
    null, null, null,
    'filmes/top-mais-queridos-semba-campeonato-oracao/poster.jpg',
    null,
    'https://www.youtube.com/watch?v=-8dllCqyWnk',
    null,
    0, 'premium', 'published', false
  ),
  (
    'Geração de Oração: A Zungueira Maweza',
    'geracao-oracao-a-zungueira-maweza',
    'Filme Geração de Oração «A Zungueira Maweza» (Turma dos bonecos — as bonequinhas da escola 4).',
    null, null, null,
    'filmes/geracao-oracao-a-zungueira-maweza/poster.jpg',
    null,
    'https://www.youtube.com/watch?v=918IEB-QCkw',
    null,
    0, 'premium', 'published', false
  ),
  (
    'Romance na sanzala',
    'romance-na-sanzala',
    'Filme em kimbundu «Romance na sanzala» (Turma dos bonecos, MC Boneco, Brinquedo Yetu).',
    null, null, null,
    'filmes/romance-na-sanzala/poster.jpg',
    null,
    'https://www.youtube.com/watch?v=5g3eBQl99vc',
    'https://www.youtube.com/watch?v=F6ZkmX8LsQU',
    0, 'premium', 'published', false
  ),
  (
    'Filme Angola (Completo)',
    'filme-angola-completo',
    'Filme Angola completo — Turma dos bonecos.',
    null, null, null,
    'filmes/filme-angola-completo/poster.jpg',
    null,
    'https://www.youtube.com/watch?v=8uyprZeRsG0',
    'https://www.youtube.com/watch?v=9MWqFDYnK80',
    0, 'premium', 'published', false
  ),
  (
    'Somos todos crianças para sempre',
    'somos-todos-criancas-para-sempre',
    'Filme «Somos todos crianças para sempre» (Turma dos bonecos / mona ya yesu).',
    null, null, null,
    'filmes/somos-todos-criancas-para-sempre/poster.jpg',
    null,
    'https://www.youtube.com/watch?v=Arp3YIcOJGk',
    'https://www.youtube.com/watch?v=w_3MPvWjRH8',
    0, 'premium', 'published', false
  ),
  (
    'Caravana da Alegria — Dança para Jesus, Quero Ser Criança de Novo',
    'caravana-da-alegria',
    'Vídeo enviado na conversa (12:39) com o título original «novo trailer — caravana da alegria, dança para Jesus, quero ser criança de novo». Primeiro vídeo partilhado do projeto.',
    null, null, null,
    'filmes/caravana-da-alegria/poster.jpg',
    null,
    'https://www.youtube.com/watch?v=w_qGpHorXJQ',
    null,
    0, 'premium', 'published', false
  ),
  (
    'Um Filme — Final Edits 1 (Português)',
    'um-filme-final-edits-1',
    '«Um Filme De Vídeo Final Edits 1 — Português, final entrega». Vídeo partilhado na conversa (17:19).',
    null, null, null,
    'filmes/um-filme-final-edits-1/poster.jpg',
    null,
    'https://www.youtube.com/watch?v=s93BFKmv3cQ',
    null,
    0, 'premium', 'published', false
  )
on conflict (slug) do nothing;

-- Atualizações idempotentes de filmes já existentes (capa, backdrop, trailer)
update public.movies
set poster_path = 'filmes/a-virgem-princesa-africana/poster.jpg',
    backdrop_path = 'filmes/a-virgem-princesa-africana/backdrop.jpg',
    trailer_url = 'https://www.youtube.com/watch?v=PuQt-dOqD00'
where slug = 'a-virgem-princesa-africana'
  and (poster_path is distinct from 'filmes/a-virgem-princesa-africana/poster.jpg'
    or backdrop_path is distinct from 'filmes/a-virgem-princesa-africana/backdrop.jpg'
    or trailer_url is distinct from 'https://www.youtube.com/watch?v=PuQt-dOqD00');

update public.movies
set trailer_url = 'https://www.youtube.com/watch?v=9MWqFDYnK80'
where slug = 'filme-angola-completo'
  and trailer_url is distinct from 'https://www.youtube.com/watch?v=9MWqFDYnK80';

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

insert into public.movie_genres (movie_id, genre_id)
select m.id, g.id
from public.movies m
join public.genres g on g.slug in ('religioso', 'familia')
where m.slug = 'caravana-da-alegria'
on conflict do nothing;

insert into public.movie_genres (movie_id, genre_id)
select m.id, g.id
from public.movies m
join public.genres g on g.slug in ('drama')
where m.slug = 'um-filme-final-edits-1'
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 4. SÉRIES / TEMPORADAS / EPISÓDIOS (ainda sem dados reais)
-- ----------------------------------------------------------------------------
-- insert into public.series (title, slug, synopsis, ...) values (...) on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- 5. AUTORES / LIVROS — catálogo real (13 livros numerados na conversa)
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
    'Autor de «Threesome: God, Husband, and Wife», «Jesus: Manual de Vida — Família Unida» e «Marry Virgin in Your 20s».',
    null
  ),
  (
    'A.D.I. Books',
    'adi-books',
    'Editora/autor de «God Against Mankind Against Machine» (Mungu Dhidi Ya Wanadamu / God on Trial) e «Last Virgin of the World». Obras em inglês e suaíli, com foco em fé e tecnologia.',
    null
  )
on conflict (slug) do nothing;

-- 5.1 LIVROS (insert completo — em bases já existentes só entram os novos)
insert into public.books
  (title, slug, synopsis, author_id, cover_path, file_path, format,
   pages, language, publisher, published_at, rating, access, status, is_featured)
values
  (
    'God Against Mankind Against Machine (Mungu Dhidi Ya Wanadamu / God on Trial)',
    'god-against-mankind-against-machine',
    'Contraste causa-efeito entre tecnologia e a fé em Jesus, e o equilíbrio de poderes. Títulos alternativos: Mungu Dhidi Ya Wanadamu, God on Trial. De African Dream Ideas (A.D.I.), em inglês e suaíli — «on the edge writer of many classics and best sellers, introspective writing for the brilliant mind». 140 páginas, Blue Rose Publishers (2024), ISBN 978-9357410335. Compra: https://www.amazon.sg/Against-Mankind-Mungu-Dhidi-Wanadamu/dp/9357410333',
    (select id from public.authors where slug = 'adi-books'),
    'livros/god-against-mankind-against-machine/cover.jpg',
    'livros/god-against-mankind-against-machine/livro.pdf',
    'pdf',
    140,
    'en',
    'Blue Rose Publishers',
    '2024-03-07',
    0,
    'premium',
    'published',
    true
  ),
  (
    'Threesome: God, Husband, and Wife — Love Over Career and Money',
    'threesome-god-husband-and-wife',
    'O livro aborda relacionamentos entre casais e conselhos para uma vida de oração no lar, incluindo orações e uma história de romance. Também publicado como «Threesome: God Wife and Husband» e «Relacionamento a Três — Deus, Marido e Mulher: amor acima de carreira e dinheiro». Bilingue: português e inglês. Autores: Faria F. Valdemiro e Yeshua Nzambi. Compra: https://blueroseone.com/store/product/threesome-god-wife-and-husband-rosl7',
    (select id from public.authors where slug = 'faria-f-valdemir'),
    'livros/threesome-god-husband-and-wife/cover.jpg',
    null,
    'pdf',
    null,
    'pt',
    null,
    '2025-01-01',
    0,
    'premium',
    'published',
    true
  ),
  (
    'The Ultimate Shortcut to Heaven (English Edition)',
    'the-ultimate-shortcut-to-heaven',
    '«The Holy Spirit wrote this book with a sense of urgency to try and prevent further unnecessary misfortunes and suffering currently and to stop people from flooding to hell after death of the body.» Inglês, 112 páginas, Xulon Press (2020), ISBN 978-1631297557. Livro indicado na conversa como «livro 3». Compra: https://www.amazon.com.br/dp/B08FCSYK54',
    (select id from public.authors where slug = 'faria-f-valdemir'),
    'livros/the-ultimate-shortcut-to-heaven/cover.jpg',
    'livros/the-ultimate-shortcut-to-heaven/livro.pdf',
    'pdf',
    112,
    'en',
    'Xulon Press',
    '2020-08-05',
    0,
    'premium',
    'published',
    false
  ),
  (
    'Fixing Women (part 1)',
    'fixing-women',
    '«The worth of 1 rich man to 20 single women, career, money or traditional love. Includes 20 prayers and a love story. Women are not men, men are not women (part 1) — Fixing broken hearts with a love story, women, and men''s prayers.» Enviado na conversa como «livro 4 — Relacionamento a 3». Em português e inglês. Ficheiro DOCX (a converter para PDF). Autor por confirmar.',
    null,
    null,
    null,
    'pdf',
    null,
    'pt',
    null,
    null,
    0,
    'premium',
    'published',
    false
  ),
  (
    'Wedding Day of the Most Romantic Man That Ever Lived (Multilingual Edition)',
    'wedding-day-of-the-most-romantic-man',
    '«The masterpiece copy is on sale for 55 million dollars making it the most expensive book ever, you can get it here almost for free, another bestseller classic, as God the creator of love allowed in here stories of romance from John Kennedy to mystical ones of love between Giants.» 256 páginas, multilingue, Blue Rose Publishers (2022-06-24), ISBN 978-9354725333. Autores: Faria F. Valdemiro e A.D.I. Conversation Books. Livro indicado na conversa como «livro 5». Ficheiro DOCX (a converter para PDF). Compra: https://www.amazon.com/dp/9354725333',
    (select id from public.authors where slug = 'faria-f-valdemir'),
    'livros/wedding-day-of-the-most-romantic-man/cover.jpg',
    null,
    'pdf',
    256,
    'multi',
    'Blue Rose Publishers',
    '2022-06-24',
    0,
    'premium',
    'published',
    false
  ),
  (
    'Last Virgin of the World (Dating Doesn''t Exist)',
    'last-virgin-of-the-world',
    '«La última virgen del mundo» / «La dernière vierge du monde». Um livro que defende a abstinência sexual até ao casamento, aborda as implicações espirituais do sexo pré-marital e mostra que o conceito de namoro (dating) não existe na Bíblia. 308 páginas, inglês, Blue Rose Publishers (2020-10-16), ISBN 978-9390396030. Autor: A.D.I. Books. Edições em espanhol e francês (ficheiro DOCX alternativo na pasta do livro). Livro indicado na conversa como «livro 6». Compra: https://www.amazon.co.uk/Last-Virgin-World-D-I/dp/9390396034',
    (select id from public.authors where slug = 'adi-books'),
    'livros/last-virgin-of-the-world/cover.jpg',
    'livros/last-virgin-of-the-world/livro.pdf',
    'pdf',
    308,
    'en',
    'Blue Rose Publishers',
    '2020-10-16',
    0,
    'premium',
    'published',
    false
  ),
  (
    'Marry Virgin in Your 20s, Have Babies — Holy Family Tree',
    'marry-virgin-in-your-twenties',
    '«Case-se virgem aos 20 anos, tenha filhos» — «Premarital sex is considered a sinful and unholy act, while the sanctity of virginity is often seen as a sacred commitment… explores the spiritual importance of purity and the benefits of following a path of moral and righteous living.» 240 páginas, inglês, Blue Rose Publishers (2025-11-04), ISBN 978-9371398244. Autor: Yeshua Nzambi. 4 idiomas: português, inglês, francês e espanhol. Livro indicado na conversa como «livro 7». Sem ficheiro na conversa. Compra: https://www.amazon.com.br/dp/9371398248',
    (select id from public.authors where slug = 'yeshua-nzambi'),
    'livros/marry-virgin-in-your-twenties/cover.jpg',
    null,
    'pdf',
    240,
    'en',
    'Blue Rose Publishers',
    '2025-11-04',
    0,
    'premium',
    'published',
    false
  ),
  (
    'Osanda: A Princesa Bantu Africana e o Camponês (The African Bantu Princess and the Peasant)',
    'osanda-a-princesa-bantu-africana',
    '«Osanda: A Princesa Bantu Africana e o Camponês» é um conto belamente escrito sobre amor, humildade e destino. Ambientada num reino africano de forte dimensão espiritual, a história acompanha a princesa Mpenda Osanda, uma nobre sábia e compassiva que decide viver entre aldeões disfarçada. À medida que ela cresce em graça e coragem, encontra um poeta mendigo com um coração tão nobre quanto o seu. A jornada de fé, autodescoberta e romance inesperado desenrola-se por uma narrativa lírica, rica em elementos culturais e fundamentada em valores cristãos. Autores: Yeshua Nzambi e Faria F. Valdemiro. Livro infantil indicado na conversa como «livro 8», com 5 idiomas no mesmo exemplar (inglês, português, lingala, umbundu…). 140 páginas, Blue Rose Publishers (2025-07-18), ISBN 978-9370185098. Compra: https://www.amazon.com.br/dp/9370185097',
    (select id from public.authors where slug = 'yeshua-nzambi'),
    'livros/osanda-a-princesa-bantu-africana/cover.jpg',
    'livros/osanda-a-princesa-bantu-africana/livro.pdf',
    'pdf',
    140,
    'multi',
    'Blue Rose Publishers',
    '2025-07-18',
    0,
    'premium',
    'published',
    false
  ),
  (
    'Learn ABC with Names, Countries and Bible Sentences for Smart Children',
    'learn-abc-countries-and-bible-sentences',
    'Título em português: «Aprenda o alfabeto com nomes de países e frases bíblicas, para crianças inteligentes». Escrito por Faria F. Valdemiro e Ixi Yetu Mandume em várias línguas: kimbundu, inglês, espanhol, suaíli, holandês, português, árabe, hindi, alemão, russo, japonês, chinês e italiano (12 idiomas dentro). 104 páginas, Blue Rose Publishers (2023-11-09), ISBN 978-9357410076. Livro indicado na conversa como «livro 9». Compra: https://www.amazon.com/dp/9357410074',
    (select id from public.authors where slug = 'faria-f-valdemir'),
    'livros/learn-abc-countries-and-bible-sentences/cover.jpg',
    'livros/learn-abc-countries-and-bible-sentences/livro.pdf',
    'pdf',
    104,
    'multi',
    'Blue Rose Publishers',
    '2023-11-09',
    0,
    'premium',
    'published',
    false
  ),
  (
    'Let''s Have a Baby — Children Special',
    'lets-have-a-baby-children-special',
    'Novela sobre um pai que deixa um diário para o filho que vai nascer na sua ausência («let''s make a baby — father and mother''s day diary from the womb»). 3 idiomas: inglês, português e francês. Livro indicado na conversa como «livro 10». Ficheiro PDF disponível. Autor por confirmar.',
    null,
    'livros/lets-have-a-baby-children-special/cover.jpg',
    'livros/lets-have-a-baby-children-special/livro.pdf',
    'pdf',
    null,
    'multi',
    null,
    null,
    0,
    'premium',
    'published',
    false
  ),
  (
    'Jesus: Manual de Vida — Família Unida (Jesus Manual of Life - Family Unite)',
    'jesus-manual-of-life-family-unite',
    '«Jesus: Manual de Vida — Família Unida» (também «Gesù manuale di vita famiglia unita» / «Manual de vida de Jesús: Familia unida»). Obra de Yeshua Nzambi com Faria F. Valdemiro, publicada pela Blue Rose Publishers a 2025-05-01 (430 páginas, ISBN-13: 978-9370187375). Abordagem prática para os desafios do dia a dia — emocionais, espirituais, psicológicos e materiais — escrita de forma acessível, inclusive para leitores que não seguem uma religião. 4 idiomas: inglês, português, italiano e espanhol. Livro indicado na conversa como «livro 11». Compra: https://www.abebooks.com/Jesus-Manual-Life--Family-Unite-Ges%C3%B9/32344930019/bd',
    (select id from public.authors where slug = 'yeshua-nzambi'),
    'livros/jesus-manual-of-life-family-unite/cover.jpg',
    'livros/jesus-manual-of-life-family-unite/livro.pdf',
    'pdf',
    430,
    'multi',
    'Blue Rose Publishers',
    '2025-05-01',
    0,
    'premium',
    'published',
    false
  ),
  (
    'Polyglots Bible Study Book of Mark (20 Languages)',
    'polyglots-bible-study-book-of-mark',
    'Estudo bíblico do poliglota — livro de Marcos («livro 12»). Coletânea do Evangelho de Marcos em 20 idiomas para viajantes, poliglotas e evangelistas; também útil para tradução. Idiomas: inglês, quimbundo, africâner, francês, árabe, português, malaio, filipino, urdu, catalão, japonês, croata, hebraico, alemão, espanhol, guzerate, oriá (odisha), russo, latim e indonésio. Ficheiro: polyglots bible study book of mark_A d i Ixi yetu Mandume_v1_7.4.2023.pdf (PDF 13 MB, 2023-04-07). Compra: https://www.amazon.ae/Polyglots-bible-study-book-mark/dp/9357049843',
    (select id from public.authors where slug = 'adi-books'),
    'livros/polyglots-bible-study-book-of-mark/cover.jpg',
    'livros/polyglots-bible-study-book-of-mark/livro.pdf',
    'pdf',
    null,
    'multi',
    null,
    '2023-04-07',
    0,
    'premium',
    'published',
    false
  ),
  (
    '40 Days and Nights Prayer Fast Start at Full Moon: New Dimension Deliverance and Miracles',
    '40-days-nights-prayer-fast-full-moon',
    'Jejum e Oração de 40 Dias e Noites com Início na Lua Cheia: Libertação e Milagres em uma Nova Dimensão («livro 13»). Explora o poder da oração e do jejum num período sagrado de quarenta dias que começa na lua cheia, encarada como portal espiritual de transformação — alinhamento divino para libertação, avanços e milagres. 6 idiomas: árabe, hindi, russo, alemão, português e inglês. Autor indicado na conversa: Faria F. Yeshua Nzambi. Ficheiro DOCX (a converter para PDF). Compra: https://www.amazon.com/dp/9371391421',
    (select id from public.authors where slug = 'faria-f-valdemir'),
    'livros/40-days-nights-prayer-fast-full-moon/cover.jpg',
    null,
    'pdf',
    null,
    'multi',
    null,
    null,
    0,
    'premium',
    'published',
    false
  )
on conflict (slug) do nothing;

-- Atualizações idempotentes dos livros já existentes (capa + sinopse com compra)
update public.books
set cover_path = 'livros/threesome-god-husband-and-wife/cover.jpg',
    synopsis = 'O livro aborda relacionamentos entre casais e conselhos para uma vida de oração no lar, incluindo orações e uma história de romance. Também publicado como «Threesome: God Wife and Husband» e «Relacionamento a Três — Deus, Marido e Mulher: amor acima de carreira e dinheiro». Bilingue: português e inglês. Autores: Faria F. Valdemiro e Yeshua Nzambi. Compra: https://blueroseone.com/store/product/threesome-god-wife-and-husband-rosl7'
where slug = 'threesome-god-husband-and-wife'
  and (cover_path is distinct from 'livros/threesome-god-husband-and-wife/cover.jpg'
    or synopsis not like '%blueroseone.com%');

update public.books
set synopsis = 'Contraste causa-efeito entre tecnologia e a fé em Jesus, e o equilíbrio de poderes. Títulos alternativos: Mungu Dhidi Ya Wanadamu, God on Trial. De African Dream Ideas (A.D.I.), em inglês e suaíli — «on the edge writer of many classics and best sellers, introspective writing for the brilliant mind». 140 páginas, Blue Rose Publishers (2024), ISBN 978-9357410335. Compra: https://www.amazon.sg/Against-Mankind-Mungu-Dhidi-Wanadamu/dp/9357410333',
    pages = 140,
    publisher = 'Blue Rose Publishers',
    published_at = '2024-03-07'
where slug = 'god-against-mankind-against-machine'
  and synopsis not like '%amazon.sg%';

-- Capas dos livros (idempotente — só preenche quando ainda é null)
update public.books set cover_path = 'livros/god-against-mankind-against-machine/cover.jpg'
where slug = 'god-against-mankind-against-machine' and cover_path is null;
update public.books set cover_path = 'livros/the-ultimate-shortcut-to-heaven/cover.jpg'
where slug = 'the-ultimate-shortcut-to-heaven' and cover_path is null;
update public.books set cover_path = 'livros/wedding-day-of-the-most-romantic-man/cover.jpg'
where slug = 'wedding-day-of-the-most-romantic-man' and cover_path is null;
update public.books set cover_path = 'livros/last-virgin-of-the-world/cover.jpg'
where slug = 'last-virgin-of-the-world' and cover_path is null;
update public.books set cover_path = 'livros/marry-virgin-in-your-twenties/cover.jpg'
where slug = 'marry-virgin-in-your-twenties' and cover_path is null;
update public.books set cover_path = 'livros/osanda-a-princesa-bantu-africana/cover.jpg'
where slug = 'osanda-a-princesa-bantu-africana' and cover_path is null;
update public.books set cover_path = 'livros/learn-abc-countries-and-bible-sentences/cover.jpg'
where slug = 'learn-abc-countries-and-bible-sentences' and cover_path is null;
update public.books set cover_path = 'livros/lets-have-a-baby-children-special/cover.jpg'
where slug = 'lets-have-a-baby-children-special' and cover_path is null;
update public.books set cover_path = 'livros/jesus-manual-of-life-family-unite/cover.jpg'
where slug = 'jesus-manual-of-life-family-unite' and cover_path is null;
update public.books set cover_path = 'livros/polyglots-bible-study-book-of-mark/cover.jpg'
where slug = 'polyglots-bible-study-book-of-mark' and cover_path is null;
update public.books set cover_path = 'livros/40-days-nights-prayer-fast-full-moon/cover.jpg'
where slug = '40-days-nights-prayer-fast-full-moon' and cover_path is null;

-- Géneros dos livros
insert into public.book_genres (book_id, genre_id)
select b.id, g.id
from public.books b
join public.genres g on g.slug in ('religioso', 'romance')
where b.slug in (
  'threesome-god-husband-and-wife',
  'fixing-women',
  'marry-virgin-in-your-twenties'
)
on conflict do nothing;

insert into public.book_genres (book_id, genre_id)
select b.id, g.id
from public.books b
join public.genres g on g.slug in ('religioso', 'ficcao-cientifica')
where b.slug = 'god-against-mankind-against-machine'
on conflict do nothing;

insert into public.book_genres (book_id, genre_id)
select b.id, g.id
from public.books b
join public.genres g on g.slug in ('religioso')
where b.slug in (
  'the-ultimate-shortcut-to-heaven',
  'last-virgin-of-the-world',
  'jesus-manual-of-life-family-unite'
)
on conflict do nothing;

insert into public.book_genres (book_id, genre_id)
select b.id, g.id
from public.books b
join public.genres g on g.slug in ('romance')
where b.slug in (
  'wedding-day-of-the-most-romantic-man',
  'osanda-a-princesa-bantu-africana'
)
on conflict do nothing;

insert into public.book_genres (book_id, genre_id)
select b.id, g.id
from public.books b
join public.genres g on g.slug in ('infantil', 'religioso')
where b.slug = 'learn-abc-countries-and-bible-sentences'
on conflict do nothing;

insert into public.book_genres (book_id, genre_id)
select b.id, g.id
from public.books b
join public.genres g on g.slug in ('infantil')
where b.slug = 'osanda-a-princesa-bantu-africana'
on conflict do nothing;

insert into public.book_genres (book_id, genre_id)
select b.id, g.id
from public.books b
join public.genres g on g.slug in ('romance', 'familia')
where b.slug = 'lets-have-a-baby-children-special'
on conflict do nothing;

insert into public.book_genres (book_id, genre_id)
select b.id, g.id
from public.books b
join public.genres g on g.slug in ('religioso')
where b.slug in (
  'polyglots-bible-study-book-of-mark',
  '40-days-nights-prayer-fast-full-moon'
)
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 6. INFO EMPRESA / PAGAMENTOS (app — ficheiro de config)
-- ----------------------------------------------------------------------------
-- Preenchido em: src/lib/company.ts
--   supportEmail .... filmesamc@gmail.com
--   phone ........... +244 973 984 035
--   conta USD ....... PayPal — africandreaminvestments@gmail.com
--   conta AOA ....... por confirmar (contas com "account" vaziam ficam ocultas)

-- ----------------------------------------------------------------------------
-- 7. VERIFICAÇÃO RÁPIDA
-- ----------------------------------------------------------------------------
-- select 'genres' t, count(*) from public.genres
-- union all select 'plans', count(*) from public.plans
-- union all select 'movies', count(*) from public.movies
-- union all select 'authors', count(*) from public.authors
-- union all select 'books', count(*) from public.books;
--
-- select title, slug, status, access, is_featured, youtube_url, trailer_url
-- from public.movies order by created_at;
--
-- select title, slug, status, file_path, cover_path, pages, publisher
-- from public.books order by created_at;
--
-- livros sem ficheiro (esperados: threesome…, fixing-women, wedding-day…,
-- marry-virgin-in-your-twenties, 40-days-nights-prayer-fast-full-moon):
-- select title, slug from public.books where file_path is null;
