import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Search } from "lucide-react";
import { MediaCard } from "@/components/media/media-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localizeContentList, localizeGenres } from "@/i18n/content";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { isHiddenGenreSlug, listBooks } from "@/lib/queries";
import { listBookGenres } from "@/lib/books-data";
import { parsePage } from "@/lib/format";
import { publicCoverUrl } from "@/lib/storage";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";
import type { Book, Genre } from "@/types/database";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return {
    title: dict.meta.booksTitle,
    description: dict.meta.booksDescription,
    alternates: localizedAlternates(locale, "/livros"),
    openGraph: pageOpenGraph(locale, "/livros"),
  };
}

function readParam(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

export default async function BooksPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const sp = await searchParams;
  const q = readParam(sp.q);
  const generoParam = readParam(sp.genero);
  const genero = isHiddenGenreSlug(generoParam) ? "" : generoParam;
  const page = parsePage(sp.page);

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let genres: Genre[] = [];
  let books: Book[] = [];
  let hasMore = false;
  let failed = false;

  try {
    const supabase = await createClient();
    const [genreList, paged] = await Promise.all([
      listBookGenres(supabase),
      listBooks(supabase, {
        genreSlug: genero || undefined,
        query: q || undefined,
        page,
      }),
    ]);
    genres = localizeGenres(genreList, dict.genres);
    books = localizeContentList(paged.items, locale);
    hasMore = paged.hasMore;
  } catch {
    failed = true;
  }

  function listHref(genreSlug?: string) {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (genreSlug) query.set("genero", genreSlug);
    const qs = query.toString();
    return href(`/livros${qs ? `?${qs}` : ""}`);
  }

  function loadMoreHref() {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (genero) query.set("genero", genero);
    query.set("page", String(page + 1));
    return href(`/livros?${query}`);
  }

  const hasFilters = Boolean(q || genero);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <header className="flex flex-col gap-5">
        <h1 className="flex items-center gap-3 text-3xl font-black tracking-tight text-white md:text-4xl">
          <BookOpen size={28} className="text-brand-400" aria-hidden="true" />
          {dict.books.title}
        </h1>

        <form
          method="get"
          action={href("/livros")}
          role="search"
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <div className="relative w-full sm:max-w-md">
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
          {genero && <input type="hidden" name="genero" value={genero} />}
          <Button type="submit" variant="secondary">
            {dict.common.search}
          </Button>
        </form>

        {genres.length > 0 && (
          <nav
            aria-label={dict.common.filterByGenre}
            className="flex flex-wrap gap-2"
          >
            <Link
              href={listHref()}
              aria-current={genero ? undefined : "page"}
              className={
                genero
                  ? "rounded-full border border-white/10 px-3.5 py-1.5 text-sm font-medium text-mist-300 transition hover:border-white/30 hover:text-white"
                  : "rounded-full border border-brand-500 bg-brand-500 px-3.5 py-1.5 text-sm font-semibold text-white"
              }
            >
              {dict.common.all}
            </Link>
            {genres.map((genre) => {
              const active = genre.slug === genero;
              return (
                <Link
                  key={genre.id}
                  href={listHref(genre.slug)}
                  aria-current={active ? "page" : undefined}
                  className={
                    active
                      ? "rounded-full border border-brand-500 bg-brand-500 px-3.5 py-1.5 text-sm font-semibold text-white"
                      : "rounded-full border border-white/10 px-3.5 py-1.5 text-sm font-medium text-mist-300 transition hover:border-white/30 hover:text-white"
                  }
                >
                  {genre.name}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <div className="mt-8">
        {failed ? (
          <ErrorState
            title={dict.common.error}
            description={dict.common.errorDescription}
          />
        ) : books.length === 0 ? (
          <EmptyState
            title={dict.common.noResults}
            description={
              hasFilters ? dict.streaming.searchHint : dict.common.emptyDescription
            }
            icon={<BookOpen size={26} aria-hidden="true" />}
            action={
              hasFilters ? (
                <Link
                  href={href("/livros")}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition hover:bg-brand-600"
                >
                  {dict.streaming.clearFilters}
                </Link>
              ) : undefined
            }
          />
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {books.map((book, index) => (
                <li key={book.id}>
                  <MediaCard
                    href={href(`/livros/${book.slug}`)}
                    title={book.title}
                    subtitle={book.authors?.name ?? null}
                    imageUrl={publicCoverUrl(book.cover_path)}
                    access={book.access}
                    rating={book.rating}
                    aspect="book"
                    priority={index < 4}
                    subtitleIcon="book"
                  />
                </li>
              ))}
            </ul>
            {hasMore && (
              <div className="mt-8 flex justify-center">
                <Link
                  href={loadMoreHref()}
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
