import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Calendar, Crown, Layers, Lock, Star, User } from "lucide-react";
import { FavoriteButton } from "@/components/favorite/favorite-button";
import { JsonLd } from "@/components/seo/jsonld";
import { MediaCard } from "@/components/media/media-card";
import { SectionHeader } from "@/components/media/row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/state";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localizeContent, localizeContentList, localizeGenres } from "@/i18n/content";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import {
  getActiveSubscription,
  getBookBySlug,
  getBooksByAuthor,
  isFavorite,
} from "@/lib/queries";
import { getBookGenres, getBookProgress } from "@/lib/books-data";
import { publicCoverUrl } from "@/lib/storage";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";
import { bookJsonLd, breadcrumbJsonLd } from "@/lib/jsonld";
import { formatDate } from "@/lib/format";
import type { Book, Genre, ReadingProgress } from "@/types/database";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  try {
    const supabase = await createClient();
    const book = await getBookBySlug(supabase, slug);
    if (!book) return {};
    const localized = localizeContent(book, locale);
    return {
      title: localized.title,
      description: localized.synopsis ?? undefined,
      alternates: localizedAlternates(locale, `/livros/${slug}`),
      openGraph: pageOpenGraph(locale, `/livros/${slug}`),
    };
  } catch {
    return {};
  }
}

type DetailData = {
  book: Book;
  genres: Genre[];
  authorBooks: Book[];
  favorite: boolean;
  hasPremium: boolean;
  userId: string | null;
  progress: ReadingProgress | null;
};

export default async function BookDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let data: DetailData | null = null;
  let failed = false;

  try {
    const supabase = await createClient();
    const fetched = await getBookBySlug(supabase, slug);
    if (fetched) {
      const book = localizeContent(fetched, locale);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [genres, authorBooks, favorite, subscription, progress] =
        await Promise.all([
          getBookGenres(supabase, book.id),
          book.author_id
            ? getBooksByAuthor(supabase, book.author_id)
            : Promise.resolve([] as Book[]),
          user ? isFavorite(supabase, user.id, "book", book.id) : Promise.resolve(false),
          user && book.access === "premium"
            ? getActiveSubscription(supabase, user.id)
            : Promise.resolve(null),
          user ? getBookProgress(supabase, user.id, book.id) : Promise.resolve(null),
        ]);

      data = {
        book,
        genres: localizeGenres(genres, dict.genres),
        authorBooks: localizeContentList(
          authorBooks.filter((item) => item.id !== book.id),
          locale,
        ),
        favorite,
        hasPremium: Boolean(subscription),
        userId: user?.id ?? null,
        progress,
      };
    }
  } catch {
    failed = true;
  }

  if (failed) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-16 md:px-8">
        <ErrorState
          title={dict.common.error}
          description={dict.common.errorDescription}
        />
      </div>
    );
  }
  if (!data) notFound();

  const { book, genres, authorBooks, favorite, hasPremium, userId, progress } =
    data;
  const canRead = book.access === "free" || hasPremium;
  const hasProgress = Boolean(progress && progress.progress > 0);

  const cover = publicCoverUrl(book.cover_path);
  const formatLabel = book.format === "pdf" ? dict.books.pdf : dict.books.epub;
  const author = book.authors ?? null;
  const meta = [book.pages, book.publisher, book.published_at].filter(Boolean);

  return (
    <div className="pb-14">
      <JsonLd
        data={[
          breadcrumbJsonLd(locale, [
            { name: dict.nav.home, path: "/" },
            { name: dict.nav.books, path: "/livros" },
            { name: book.title, path: `/livros/${book.slug}` },
          ]),
          bookJsonLd({
            locale,
            slug: book.slug,
            path: `/livros/${book.slug}`,
            title: book.title,
            description: book.synopsis,
            image: cover,
            author: author?.name ?? null,
            pages: book.pages,
            publisher: book.publisher,
            publishedAt: book.published_at,
            language: book.language,
          }),
        ]}
      />
      <section className="relative isolate overflow-hidden border-b border-white/5 bg-gradient-to-b from-ink-800/70 via-ink-900 to-ink-950">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-8 px-4 py-10 md:flex-row md:px-8 md:py-14">
          <div className="relative aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-2xl bg-ink-800 ring-1 ring-white/10 md:w-56">
            {cover ? (
              <Image
                src={cover}
                alt={book.title}
                fill
                priority
                sizes="(max-width: 768px) 160px, 224px"
                className="object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink-700 via-ink-800 to-ink-900"
                aria-hidden="true"
              >
                <span className="text-5xl font-black text-white/10">
                  {book.title.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={book.access === "premium" ? "premium" : "free"}>
                {book.access === "premium" ? dict.common.premium : dict.common.free}
              </Badge>
              <span className="rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-xs font-medium text-mist-300 backdrop-blur">
                {formatLabel}
              </span>
              {book.rating > 0 && (
                <span className="flex items-center gap-1 rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-xs font-bold text-gold-400 backdrop-blur">
                  <Star size={11} fill="currentColor" aria-hidden="true" />
                  {book.rating.toFixed(1)}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-start gap-4">
              <h1 className="text-3xl font-black leading-[1.05] tracking-tight text-white md:text-5xl">
                {book.title}
              </h1>
              <FavoriteButton
                targetType="book"
                targetId={book.id}
                initialFavorite={favorite}
                className="ml-auto mt-1 shrink-0"
              />
            </div>

            {author && (
              <Link
                href={href(`/autores/${author.slug}`)}
                className="mt-3 inline-flex w-fit items-center gap-2 text-sm font-semibold text-mist-300 transition-colors hover:text-white"
              >
                <User size={15} aria-hidden="true" />
                {author.name}
              </Link>
            )}

            {meta.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-mist-400">
                {book.pages ? (
                  <span className="flex items-center gap-1.5">
                    <Layers size={15} aria-hidden="true" />
                    {book.pages} {dict.common.pages}
                  </span>
                ) : null}
                {book.publisher ? (
                  <span className="flex items-center gap-1.5">
                    <BookOpen size={15} aria-hidden="true" />
                    {book.publisher}
                  </span>
                ) : null}
                {book.published_at ? (
                  <span className="flex items-center gap-1.5">
                    <Calendar size={15} aria-hidden="true" />
                    {formatDate(book.published_at, locale)}
                  </span>
                ) : null}
              </div>
            )}

            {canRead ? (
              <div className="mt-6 flex flex-col gap-4">
                <Link
                  href={href(`/livros/${book.slug}/ler`)}
                  className="inline-flex h-12 w-fit items-center gap-2 rounded-full bg-brand-500 px-7 text-sm font-bold text-white shadow-[0_8px_24px_-8px_rgba(225,29,46,0.6)] transition hover:bg-brand-600"
                >
                  <BookOpen size={17} aria-hidden="true" />
                  {hasProgress ? dict.books.resume : dict.books.read}
                </Link>

                {hasProgress && progress && (
                  <div className="max-w-md">
                    <div className="flex items-center justify-between text-xs font-semibold text-mist-400">
                      <span>{dict.books.progress}</span>
                      <span>{Math.round(progress.progress)}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{
                          width: `${Math.min(100, Math.max(0, progress.progress))}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 flex max-w-md flex-col items-start gap-4 rounded-2xl border border-white/10 bg-ink-900/70 px-6 py-8">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
                  {userId ? <Crown size={24} aria-hidden="true" /> : <Lock size={24} aria-hidden="true" />}
                </span>
                <p className="text-base font-semibold text-white">
                  {userId ? dict.books.premiumToRead : dict.books.loginToRead}
                </p>
                <Link href={userId ? href("/premium") : localePath(locale, `/entrar?next=${encodeURIComponent(localePath(locale, `/livros/${book.slug}`))}`)}>
                  <Button size="lg">
                    {userId ? dict.premium.subscribe : dict.nav.login}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1600px] flex-col gap-12 px-4 pt-8 md:px-8">
        <section aria-label={dict.books.synopsis}>
          <h2 className="flex items-center gap-3 text-lg font-bold text-white md:text-xl">
            <span className="h-5 w-1 rounded-full bg-brand-500" aria-hidden="true" />
            {dict.books.synopsis}
          </h2>
          {book.synopsis ? (
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-mist-300 md:text-base">
              {book.synopsis}
            </p>
          ) : (
            <p className="mt-4 text-sm text-mist-400">{dict.common.emptyDescription}</p>
          )}
          {genres.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {genres.map((genre) => (
                <Link key={genre.id} href={href(`/livros?genero=${genre.slug}`)}>
                  <Badge tone="neutral">{genre.name}</Badge>
                </Link>
              ))}
            </div>
          )}
        </section>

        {authorBooks.length > 0 && (
          <section aria-label={dict.books.authorBooks}>
            <SectionHeader
              title={dict.books.authorBooks}
              href={author ? href(`/autores/${author.slug}`) : undefined}
              linkLabel={dict.common.seeAll}
            />
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {authorBooks.map((item) => (
                <li key={item.id}>
                  <MediaCard
                    href={href(`/livros/${item.slug}`)}
                    title={item.title}
                    subtitle={author?.name ?? null}
                    imageUrl={publicCoverUrl(item.cover_path)}
                    access={item.access}
                    rating={item.rating}
                    aspect="book"
                    subtitleIcon="book"
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
