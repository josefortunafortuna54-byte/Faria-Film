import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, User } from "lucide-react";
import { MediaCard } from "@/components/media/media-card";
import { SectionHeader } from "@/components/media/row";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localizeContentList } from "@/i18n/content";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { getAuthorBySlug, getBooksByAuthor } from "@/lib/queries";
import { publicCoverUrl } from "@/lib/storage";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";
import type { Author, Book } from "@/types/database";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  try {
    const supabase = await createClient();
    const author = await getAuthorBySlug(supabase, slug);
    if (!author) return {};
    return {
      title: author.name,
      description: author.bio ?? undefined,
      alternates: localizedAlternates(locale, `/autores/${slug}`),
      openGraph: pageOpenGraph(locale, `/autores/${slug}`),
    };
  } catch {
    return {};
  }
}

export default async function AuthorPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let author: Author | null = null;
  let books: Book[] = [];
  let failed = false;

  try {
    const supabase = await createClient();
    author = await getAuthorBySlug(supabase, slug);
    if (author)
      books = localizeContentList(
        await getBooksByAuthor(supabase, author.id),
        locale,
      );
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
  if (!author) notFound();

  const photo = publicCoverUrl(author.photo_path);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <header className="flex flex-col gap-6 border-b border-white/5 pb-8 md:flex-row md:items-center md:gap-8">
        <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-full bg-ink-800 ring-1 ring-white/10 md:h-36 md:w-36">
          {photo ? (
            <Image
              src={photo}
              alt={author.name}
              fill
              priority
              sizes="144px"
              className="object-cover"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink-700 via-ink-800 to-ink-900"
              aria-hidden="true"
            >
              <User size={40} className="text-white/15" />
            </div>
          )}
        </div>

        <div className="min-w-0">
          <h1 className="text-3xl font-black tracking-tight text-white md:text-4xl">
            {author.name}
          </h1>
          {author.bio && (
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-mist-300 md:text-base">
              {author.bio}
            </p>
          )}
        </div>
      </header>

      <div className="mt-8">
        <SectionHeader title={dict.books.authorBooks} />
        {books.length > 0 ? (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {books.map((book, index) => (
              <li key={book.id}>
                <MediaCard
                  href={href(`/livros/${book.slug}`)}
                  title={book.title}
                  subtitle={author.name}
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
        ) : (
          <EmptyState
            title={dict.common.empty}
            description={dict.common.emptyDescription}
            icon={<BookOpen size={26} aria-hidden="true" />}
            action={
              <Link
                href={href("/livros")}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition hover:bg-brand-600"
              >
                {dict.books.title}
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}
