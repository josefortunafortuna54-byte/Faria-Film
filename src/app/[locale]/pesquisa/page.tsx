import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Search } from "lucide-react";
import { MediaCard } from "@/components/media/media-card";
import { SectionHeader } from "@/components/media/row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { searchAll } from "@/lib/queries";
import { publicCoverUrl } from "@/lib/storage";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

type Results = Awaited<ReturnType<typeof searchAll>>;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.streaming.searchTitle, description: dict.streaming.searchHint };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let results: Results | null = null;
  let failed = false;

  if (q) {
    try {
      const supabase = await createClient();
      results = await searchAll(supabase, q);
    } catch {
      failed = true;
    }
  }

  const total = results
    ? results.movies.length + results.series.length + results.books.length
    : 0;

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
              placeholder={dict.common.searchPlaceholder}
              aria-label={dict.common.search}
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="secondary">
            {dict.common.search}
          </Button>
        </form>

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
                        subtitleIcon={BookOpen}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
