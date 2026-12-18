import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Heart } from "lucide-react";
import { MediaCard } from "@/components/media/media-card";
import { SectionHeader } from "@/components/media/row";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localizeContentList } from "@/i18n/content";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { previewSource } from "@/lib/format";
import { getFavoritesResolved } from "@/lib/streaming-data";
import { publicCoverUrl } from "@/lib/storage";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.favorites.title };
}

export default async function FavoritesPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let favorites: Awaited<ReturnType<typeof getFavoritesResolved>> | null = null;
  let failed = false;
  let needsLogin = false;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      needsLogin = true;
    } else {
      const resolved = await getFavoritesResolved(supabase, user.id);
      favorites = {
        movies: localizeContentList(resolved.movies, locale),
        series: localizeContentList(resolved.series, locale),
        books: localizeContentList(resolved.books, locale),
      };
    }
  } catch {
    failed = true;
  }

  if (needsLogin) redirect(localePath(locale, `/entrar?next=${encodeURIComponent(href("/favoritos"))}`));

  if (failed || !favorites) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
        <h1 className="text-3xl font-black tracking-tight text-white md:text-4xl">
          {dict.favorites.title}
        </h1>
        <div className="mt-8">
          <ErrorState
            title={dict.common.error}
            description={dict.common.errorDescription}
          />
        </div>
      </div>
    );
  }

  const isEmpty =
    favorites.movies.length === 0 &&
    favorites.series.length === 0 &&
    favorites.books.length === 0;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-black tracking-tight text-white md:text-4xl">
          {dict.favorites.title}
        </h1>
        <p className="text-sm text-mist-400">{dict.favorites.emptyDescription}</p>
      </header>

      <div className="mt-8">
        {isEmpty ? (
          <EmptyState
            title={dict.favorites.empty}
            description={dict.favorites.emptyDescription}
            icon={<Heart size={26} aria-hidden="true" />}
            action={
              <Link
                href={href("/filmes")}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition hover:bg-brand-600"
              >
                {dict.streaming.movies}
              </Link>
            }
          />
        ) : (
          <div className="flex flex-col gap-12">
            {favorites.movies.length > 0 && (
              <section aria-label={dict.streaming.movies}>
                <SectionHeader title={dict.streaming.movies} />
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {favorites.movies.map((movie) => (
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

            {favorites.series.length > 0 && (
              <section aria-label={dict.streaming.series}>
                <SectionHeader title={dict.streaming.series} />
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {favorites.series.map((item) => (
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

            {favorites.books.length > 0 && (
              <section aria-label={dict.books.title}>
                <SectionHeader title={dict.books.title} />
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {favorites.books.map((book) => (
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
          </div>
        )}
      </div>
    </div>
  );
}
