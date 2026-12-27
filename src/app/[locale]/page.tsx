import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles, Crown, Film, Play } from "lucide-react";
import { Hero, type HeroItem } from "@/components/media/hero";
import { CardSlot, RowSection } from "@/components/media/row";
import { MediaCard } from "@/components/media/media-card";
import { Reveal } from "@/components/media/reveal";
import { MoreWatching, type MoreWatchingItem } from "@/components/media/more-watching";
import {
  BrowseSections,
  type BrowseItem,
  type GenreOption,
} from "@/components/media/genre-filter";
import { EmptyState } from "@/components/ui/state";
import { localePath } from "@/i18n/paths";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localizeContentList, localizeGenres, localizedTitle } from "@/i18n/content";
import { createClient } from "@/lib/supabase/server";
import { publicCoverUrl } from "@/lib/storage";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";
import { websiteJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/jsonld";
import { previewSource } from "@/lib/format";
import {
  getFeaturedTitles,
  getGenres,
  getLatestBooks,
  getLatestMovies,
  getLatestSeries,
  getReadingProgress,
} from "@/lib/queries";
import { getWatchHistoryResolved } from "@/lib/streaming-data";
import { formatMinutes } from "@/lib/format";
import type { Movie } from "@/types/database";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    alternates: localizedAlternates(locale, "/"),
    openGraph: pageOpenGraph(locale, "/"),
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let featured: HeroItem[] = [];
  let movies: Awaited<ReturnType<typeof getLatestMovies>> = [];
  let documentaries: Movie[] = [];
  let shorts: Movie[] = [];
  let series: Awaited<ReturnType<typeof getLatestSeries>> = [];
  let books: Awaited<ReturnType<typeof getLatestBooks>> = [];
  let genres: GenreOption[] = [];
  let genreLinks = new Map<string, string[]>();
  let continueItems: MoreWatchingItem[] = [];

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [featuredData, moviesData, seriesData, booksData, history, reading] =
      await Promise.all([
        getFeaturedTitles(supabase),
        getLatestMovies(supabase, 24),
        getLatestSeries(supabase, 24),
        getLatestBooks(supabase, 12),
        user
          ? getWatchHistoryResolved(supabase, user.id, locale)
          : Promise.resolve([]),
        user ? getReadingProgress(supabase, user.id) : Promise.resolve([]),
      ]);

    const [documentaryData, shortData] = await Promise.all([
      getLatestMovies(supabase, 12, "documentary"),
      getLatestMovies(supabase, 12, "short"),
    ]);

    const featuredMovieIds = featuredData
      .filter((item) => item.kind === "movie")
      .map((item) => item.id);
    const featuredSeriesIds = featuredData
      .filter((item) => item.kind === "series")
      .map((item) => item.id);

    const movieIds = [
      ...new Set([...moviesData.map((m) => m.id), ...featuredMovieIds]),
    ];
    const seriesIds = [
      ...new Set([...seriesData.map((s) => s.id), ...featuredSeriesIds]),
    ];

    const [movieGenreRows, seriesGenreRows, genreList] = await Promise.all([
      movieIds.length > 0
        ? supabase
            .from("movie_genres")
            .select("movie_id, genre_id")
            .in("movie_id", movieIds)
        : Promise.resolve({ data: null, error: null }),
      seriesIds.length > 0
        ? supabase
            .from("series_genres")
            .select("series_id, genre_id")
            .in("series_id", seriesIds)
        : Promise.resolve({ data: null, error: null }),
      getGenres(supabase),
    ]);

    genreLinks = new Map();
    for (const row of (movieGenreRows.data ?? []) as {
      movie_id: string;
      genre_id: string;
    }[]) {
      const key = `movie-${row.movie_id}`;
      genreLinks.set(key, [...(genreLinks.get(key) ?? []), row.genre_id]);
    }
    for (const row of (seriesGenreRows.data ?? []) as {
      series_id: string;
      genre_id: string;
    }[]) {
      const key = `series-${row.series_id}`;
      genreLinks.set(key, [...(genreLinks.get(key) ?? []), row.genre_id]);
    }
    genres = localizeGenres(
      genreList.map((g) => ({ id: g.id, name: g.name, slug: g.slug })),
      dict.genres,
    );

    const genreNameById = new Map(genres.map((g) => [g.id, g.name]));
    const namesFor = (key: string) =>
      (genreLinks.get(key) ?? [])
        .map((id) => genreNameById.get(id))
        .filter((name): name is string => Boolean(name));

    featured = localizeContentList(featuredData, locale).map((item) => ({
      id: `${item.kind}-${item.id}`,
      title: item.title,
      imageUrl: publicCoverUrl(item.backdrop_path ?? item.poster_path),
      href: href(
        item.kind === "movie" ? `/filmes/${item.slug}` : `/series/${item.slug}`,
      ),
      year: item.release_year ? String(item.release_year) : null,
      rating: item.rating,
      duration:
        "duration_minutes" in item && item.duration_minutes
          ? formatMinutes(item.duration_minutes)
          : null,
      ageRating: item.age_rating,
      synopsis: item.synopsis,
      kind: item.kind,
      genreNames: namesFor(`${item.kind}-${item.id}`),
      trailerUrl: "trailer_url" in item ? item.trailer_url : null,
      access: item.access,
    }));

    movies = localizeContentList(moviesData, locale);
    documentaries = localizeContentList(documentaryData, locale);
    shorts = localizeContentList(shortData, locale);
    series = localizeContentList(seriesData, locale);
    books = localizeContentList(booksData, locale);

    continueItems = [
      ...history.slice(0, 3).map((item) => {
        const durationLabel = formatMinutes(
          Math.round(item.durationSeconds / 60),
        );
        const subtitle =
          item.kind === "episode"
            ? [
                item.seasonNumber !== null
                  ? `${dict.common.season} ${item.seasonNumber}`
                  : "",
                item.episodeNumber !== null
                  ? `${dict.common.episode} ${item.episodeNumber}`
                  : "",
                durationLabel,
              ]
                .filter(Boolean)
                .join(" · ")
            : durationLabel;

        return {
          id: item.id,
          title: item.title,
          subtitle,
          imageUrl: publicCoverUrl(item.imagePath),
          href: item.href,
          kind: "video" as const,
          progress:
            item.durationSeconds > 0
              ? (item.progressSeconds / item.durationSeconds) * 100
              : 0,
        };
      }),
      ...reading
        .filter((r) => r.books)
        .slice(0, 3)
        .map((r) => ({
          id: r.id,
          title: localizedTitle(r.books!, locale),
          subtitle: `${dict.books.progress}: ${Math.round(r.progress)}%`,
          imageUrl: publicCoverUrl(r.books!.cover_path),
          href: href(`/livros/${r.books!.slug}/ler`),
          kind: "book" as const,
          progress: r.progress,
        })),
    ].slice(0, 3);
  } catch {
    // Sem Supabase configurado ou erro de rede — estados vazios são mostrados.
  }

  const trending = [
    ...movies.map((m) => ({ item: m, kind: "movie" as const })),
    ...series.map((s) => ({ item: s, kind: "series" as const })),
  ].sort((a, b) => b.item.created_at.localeCompare(a.item.created_at));

  const browseItems: BrowseItem[] = trending.map(({ item, kind }) => ({
    key: `${kind}-${item.id}`,
    href: href(
      kind === "movie" ? `/filmes/${item.slug}` : `/series/${item.slug}`,
    ),
    title: item.title,
    subtitle: item.release_year ? String(item.release_year) : null,
    imageUrl: publicCoverUrl(item.poster_path),
    previewUrl: previewSource(item),
    rating: item.rating,
    genreIds: genreLinks.get(`${kind}-${item.id}`) ?? [],
  }));

  const hasContinue = continueItems.some((i) => i.title && i.href !== "#");
  const sideItems =
    continueItems.length > 0
      ? continueItems
      : browseItems.slice(0, 6).map((item) => ({
          id: item.key,
          title: item.title,
          subtitle: item.subtitle ?? "",
          imageUrl: item.imageUrl,
          href: item.href,
          kind: "meta" as const,
          progress: null,
        }));
  const sideTitle =
    continueItems.length > 0
      ? hasContinue
        ? dict.home.continueWatching
        : dict.home.continueReading
      : dict.home.trending;

  return (
    <div className="pb-8">
      <JsonLd data={websiteJsonLd(locale)} />
      <div className="mx-auto flex max-w-[1600px] flex-col gap-10 px-4 pt-5 md:px-8 md:pt-6">
        <h1 className="font-display text-3xl leading-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.7)] md:text-4xl">
          {dict.meta.title}
        </h1>

        <Reveal>
          {featured.length > 0 ? (
            <Hero
              items={featured}
              aside={
                sideItems.length > 0 ? (
                  <MoreWatching
                    items={sideItems}
                    title={sideTitle}
                    href={
                      continueItems.length > 0
                        ? href("/historico")
                        : href("/filmes")
                    }
                  />
                ) : undefined
              }
            />
          ) : (
            <WelcomeHero dict={dict} href={href} />
          )}
        </Reveal>

        <Reveal>
          <BrowseSections
            items={browseItems}
            genres={genres}
            seeAllHref={href("/filmes")}
            labels={{
              filterByGenre: dict.common.filterByGenre,
              trending: dict.home.trending,
              top10: dict.home.top10,
              seeAll: dict.home.seeAll,
              emptyTitle: dict.common.empty,
              emptyDescription: dict.common.emptyDescription,
            }}
          />
        </Reveal>

        {books.length > 0 ? (
          <Reveal>
            <RowSection
              title={dict.home.digitalLibrary}
              kicker={dict.nav.books}
              href={href("/livros")}
              linkLabel={dict.home.seeAll}
            >
              {books.map((book) => (
                <CardSlot key={book.id}>
                  <MediaCard
                    href={href(`/livros/${book.slug}`)}
                    title={book.title}
                    subtitle={book.authors?.name ?? null}
                    imageUrl={publicCoverUrl(book.cover_path)}
                    access={book.access}
                    rating={book.rating}
                    subtitleIcon="book"
                  />
                </CardSlot>
              ))}
            </RowSection>
          </Reveal>
        ) : (
          <EmptyState
            title={dict.common.empty}
            description={dict.common.emptyDescription}
            icon={<Sparkles size={26} aria-hidden="true" />}
          />
        )}

        {documentaries.length > 0 && (
          <Reveal>
            <RowSection
              title={dict.home.documentaries}
              kicker={dict.streaming.movies}
              href={href("/filmes?tipo=documentary")}
              linkLabel={dict.home.seeAll}
            >
              {documentaries.map((movie) => (
                <CardSlot key={`doc-${movie.id}`}>
                  <MediaCard
                    href={href(`/filmes/${movie.slug}`)}
                    title={movie.title}
                    subtitle={movie.release_year ? String(movie.release_year) : null}
                    imageUrl={publicCoverUrl(movie.poster_path)}
                    previewUrl={previewSource(movie)}
                    access={movie.access}
                    rating={movie.rating}
                  />
                </CardSlot>
              ))}
            </RowSection>
          </Reveal>
        )}

        {shorts.length > 0 && (
          <Reveal>
            <RowSection
              title={dict.home.shorts}
              kicker={dict.streaming.movies}
              href={href("/filmes?tipo=short")}
              linkLabel={dict.home.seeAll}
            >
              {shorts.map((movie) => (
                <CardSlot key={`short-${movie.id}`}>
                  <MediaCard
                    href={href(`/filmes/${movie.slug}`)}
                    title={movie.title}
                    subtitle={movie.release_year ? String(movie.release_year) : null}
                    imageUrl={publicCoverUrl(movie.poster_path)}
                    previewUrl={previewSource(movie)}
                    access={movie.access}
                    rating={movie.rating}
                  />
                </CardSlot>
              ))}
            </RowSection>
          </Reveal>
        )}

        {trending.length > 0 && (
          <Reveal>
            <RowSection
              title={dict.home.recommended}
              kicker={dict.home.trending}
              href={href("/filmes")}
              linkLabel={dict.home.seeAll}
            >
              {trending.map(({ item, kind }) => (
                <CardSlot key={`rec-${kind}-${item.id}`}>
                  <MediaCard
                    href={href(
                      kind === "movie"
                        ? `/filmes/${item.slug}`
                        : `/series/${item.slug}`,
                    )}
                    title={item.title}
                    subtitle={
                      item.release_year ? String(item.release_year) : null
                    }
                    imageUrl={publicCoverUrl(
                      item.backdrop_path ?? item.poster_path,
                    )}
                    previewUrl={previewSource(item)}
                    access={item.access}
                    rating={item.rating}
                    aspect="landscape"
                  />
                </CardSlot>
              ))}
            </RowSection>
          </Reveal>
        )}

        {trending.length === 0 && books.length === 0 && (
          <EmptyState
            title={dict.common.empty}
            description={dict.common.emptyDescription}
            icon={<Film size={26} aria-hidden="true" />}
            action={
              <Link
                href={href("/premium")}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition hover:bg-brand-600"
              >
                <Crown size={16} aria-hidden="true" />
                {dict.nav.premium}
              </Link>
            }
          />
        )}

        <Reveal>
          <section
            aria-labelledby="sobre-cinebook"
            className="rounded-3xl border border-white/10 bg-ink-900/60 p-6 md:p-8"
          >
            <h2
              id="sobre-cinebook"
              className="text-lg font-bold text-white md:text-xl"
            >
              {dict.home.aboutTitle}
            </h2>
            <div className="mt-4 max-w-4xl space-y-4 text-sm leading-relaxed text-mist-300 md:text-base">
              <p>{dict.home.aboutP1}</p>
              <p>{dict.home.aboutP2}</p>
            </div>
          </section>
        </Reveal>
      </div>
    </div>
  );
}

function WelcomeHero({
  dict,
  href,
}: {
  dict: Dictionary;
  href: (path: string) => string;
}) {
  return (
    <section className="relative isolate flex min-h-[340px] flex-col overflow-hidden rounded-3xl ring-1 ring-white/5 xl:min-h-[420px]">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(30,58,120,0.55),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(225,29,46,0.22),transparent_50%),linear-gradient(180deg,#000,#05070f)]" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(1.5px 1.5px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 60% 70%, #fff, transparent), radial-gradient(1.5px 1.5px at 80% 20%, #fff, transparent), radial-gradient(1px 1px at 40% 80%, #fff, transparent), radial-gradient(1.5px 1.5px at 90% 55%, #fff, transparent)",
            backgroundSize: "100% 100%",
          }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.90),transparent_75%)]" />
        <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_18%_85%,rgba(225,29,46,0.20),transparent_70%)]" />
        <div className="film-grain absolute inset-0" />
        <div className="vignette absolute inset-0" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-end p-5 sm:p-6 lg:p-7">
        <div className="max-w-2xl animate-hero-in">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-400">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={13} aria-hidden="true" />
              Luar Company
            </span>
            <span className="text-white/30" aria-hidden="true">
              /
            </span>
            <span className="text-mist-300">
              {dict.streaming.movies} · {dict.streaming.series} ·{" "}
              {dict.nav.books}
            </span>
          </p>
          <h2 className="mt-3 line-clamp-2 font-display text-4xl leading-[0.95] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-5xl xl:text-6xl">
            {dict.footer.tagline}
          </h2>
          <p className="mt-5 line-clamp-2 max-w-xl text-sm leading-relaxed text-mist-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-base">
            {dict.meta.description}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href={href("/filmes")}
              className="inline-flex h-12 items-center gap-2.5 rounded-full bg-white px-7 text-sm font-bold text-black transition hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <Play size={16} fill="currentColor" aria-hidden="true" />
              {dict.nav.movies}
            </Link>
            <Link
              href={href("/premium")}
              className="inline-flex h-12 items-center gap-2.5 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <Crown size={16} aria-hidden="true" />
              {dict.premium.subtitle}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
