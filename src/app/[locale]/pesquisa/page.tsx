import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Search } from "lucide-react";
import { MediaCard } from "@/components/media/media-card";
import { SectionHeader } from "@/components/media/row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localizeContentList, localizeGenres } from "@/i18n/content";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { getGenres, isHiddenGenreSlug, searchAll, type SearchResults, type SearchTipo } from "@/lib/queries";
import { parsePage, previewSource } from "@/lib/format";
import { publicCoverUrl } from "@/lib/storage";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";
import type { Genre } from "@/types/database";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

type Results = SearchResults;

const TIPO_VALUES: Record<string, SearchTipo> = {
  filmes: "movies",
  series: "series",
  livros: "books",
};

function parseTipo(value: string): SearchTipo | undefined {
  return TIPO_VALUES[value];
}

function tipoSlug(tipo: SearchTipo): string {
  return Object.keys(TIPO_VALUES).find((key) => TIPO_VALUES[key] === tipo) ?? "";
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return {
    title: dict.streaming.searchTitle,
    description: dict.streaming.searchHint,
    alternates: localizedAlternates(locale, "/pesquisa"),
    openGraph: pageOpenGraph(locale, "/pesquisa"),
  };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const generoRaw = typeof sp.genero === "string" ? sp.genero.trim() : "";
  const genero = isHiddenGenreSlug(generoRaw) ? "" : generoRaw;
  const tipo = typeof sp.tipo === "string" ? parseTipo(sp.tipo) : undefined;
  const page = parsePage(sp.page);

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let results: Results | null = null;
  let genres: Genre[] = [];
  let failed = false;

  if (q) {
    try {
      const supabase = await createClient();
      const [search, genreList] = await Promise.all([
        searchAll(supabase, q, {
          tipo,
          genreSlug: genero || undefined,
          page,
        }),
        getGenres(supabase),
      ]);
      results = {
        ...search,
        movies: localizeContentList(search.movies, locale),
        series: localizeContentList(search.series, locale),
        books: localizeContentList(search.books, locale),
      };
      genres = localizeGenres(genreList, dict.genres);
    } catch {
      failed = true;
    }
  }

  const total = results
    ? results.movies.length + results.series.length + results.books.length
    : 0;

  function searchHref(options: { tipo?: SearchTipo; genero?: string; page?: number }) {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (options.tipo) query.set("tipo", tipoSlug(options.tipo));
    if (options.genero) query.set("genero", options.genero);
    if (options.page && options.page > 1) query.set("page", String(options.page));
    const qs = query.toString();
    return href(`/pesquisa${qs ? `?${qs}` : ""}`);
  }

  const tabs: { tipo?: SearchTipo; label: string }[] = [
    { tipo: undefined, label: dict.common.all },
    { tipo: "movies", label: dict.streaming.movies },
    { tipo: "series", label: dict.streaming.series },
    { tipo: "books", label: dict.books.title },
  ];

  const chipClass = (active: boolean) =>
    active
      ? "rounded-full border border-brand-500 bg-brand-500 px-3.5 py-1.5 text-sm font-semibold text-white"
      : "rounded-full border border-white/10 px-3.5 py-1.5 text-sm font-medium text-mist-300 transition hover:border-white/30 hover:text-white";

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <header className="flex flex-col gap-5">
        <h1 className="text-3xl font-black tracking-tight text-white md:text-4xl">
          {dict.streaming.searchTitle}
        </h1>

        <form
          method="get"
          action={href("/pesquisa")}
          role="search"
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <div className="relative w-full sm:max-w-lg">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500"
              aria-hidden="true"
            />
            <Input
              type="search"
              name="q"
              defaultValue={q}
              placeholder={dict.streaming.searchPlaceholder}
              aria-label={dict.common.search}
              className="pl-10"
            />
          </div>
          {tipo && <input type="hidden" name="tipo" value={tipoSlug(tipo)} />}
          {genero && <input type="hidden" name="genero" value={genero} />}
          <Button type="submit" variant="secondary">
            {dict.common.search}
          </Button>
        </form>

        <nav aria-label={dict.common.filterByGenre} className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = tab.tipo === tipo;
            return (
              <Link
                key={tab.label}
                href={searchHref({ tipo: tab.tipo, genero: genero || undefined })}
                aria-current={active ? "page" : undefined}
                className={chipClass(active)}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {q && genres.length > 0 && (
          <nav aria-label={dict.common.filterByGenre} className="flex flex-wrap gap-2">
            <Link
              href={searchHref({ tipo })}
              aria-current={genero ? undefined : "page"}
              className={chipClass(!genero)}
            >
              {dict.common.all}
            </Link>
            {genres.map((genre) => (
              <Link
                key={genre.id}
                href={searchHref({ tipo, genero: genre.slug })}
                aria-current={genero === genre.slug ? "page" : undefined}
                className={chipClass(genero === genre.slug)}
              >
                {genre.name}
              </Link>
            ))}
          </nav>
        )}

        {q && (
          <p className="text-sm text-mist-400">
            {dict.streaming.resultsFor} “{q}”
          </p>
        )}
      </header>

      <div className="mt-8 flex flex-col gap-12">
        {failed ? (
          <ErrorState
            title={dict.common.error}
            description={dict.common.errorDescription}
          />
        ) : !q ? (
          <EmptyState
            title={dict.streaming.searchTitle}
            description={dict.streaming.searchHint}
            icon={<Search size={26} aria-hidden="true" />}
          />
        ) : total === 0 ? (
          <EmptyState
            title={dict.common.noResults}
            description={dict.streaming.searchHint}
            icon={<Search size={26} aria-hidden="true" />}
            action={
              <Link
                href={href("/pesquisa")}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition hover:bg-brand-600"
              >
                {dict.streaming.clearFilters}
              </Link>
            }
          />
        ) : (
          <>
            {results && results.movies.length > 0 && (
              <section aria-label={dict.streaming.movies}>
                <SectionHeader title={dict.streaming.movies} />
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {results.movies.map((movie) => (
                    <li key={movie.id}>
                      <MediaCard
                        href={href(`/filmes/${movie.slug}`)}
                        title={movie.title}
                        subtitle={movie.release_year ? String(movie.release_year) : null}
                        imageUrl={publicCoverUrl(movie.poster_path)}
                        previewUrl={previewSource(movie)}
                        access={movie.access}
                        rating={movie.rating}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results && results.series.length > 0 && (
              <section aria-label={dict.streaming.series}>
                <SectionHeader title={dict.streaming.series} />
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {results.series.map((item) => (
                    <li key={item.id}>
                      <MediaCard
                        href={href(`/series/${item.slug}`)}
                        title={item.title}
                        subtitle={item.release_year ? String(item.release_year) : null}
                        imageUrl={publicCoverUrl(item.poster_path)}
                        previewUrl={previewSource(item)}
                        access={item.access}
                        rating={item.rating}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results && results.books.length > 0 && (
              <section aria-label={dict.books.title}>
                <SectionHeader title={dict.books.title} />
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {results.books.map((book) => (
                    <li key={book.id}>
                      <MediaCard
                        href={href(`/livros/${book.slug}`)}
                        title={book.title}
                        subtitle={book.authors?.name ?? null}
                        imageUrl={publicCoverUrl(book.cover_path)}
                        access={book.access}
                        rating={book.rating}
                        aspect="book"
                        subtitleIcon="book"
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results?.hasMore && (
              <div className="flex justify-center">
                <Link
                  href={searchHref({ tipo, genero: genero || undefined, page: page + 1 })}
                  scroll={false}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition hover:bg-brand-600"
                >
                  {dict.common.loadMore}
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
