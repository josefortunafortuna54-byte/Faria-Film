import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Crown, Lock } from "lucide-react";
import { Reader } from "@/components/reader/reader";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localizeContent } from "@/i18n/content";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { getActiveSubscription, getBookBySlug } from "@/lib/queries";
import { getBookFileUrl, getBookProgress } from "@/lib/books-data";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";
import type { Book, ReadingProgress } from "@/types/database";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  try {
    const dict = await getDictionary(locale);
    const supabase = await createClient();
    const book = await getBookBySlug(supabase, slug);
    if (!book) return { title: dict.books.reader };
    return {
      title: `${localizeContent(book, locale).title} · ${dict.books.reader}`,
      alternates: localizedAlternates(locale, `/livros/${slug}/ler`),
      openGraph: pageOpenGraph(locale, `/livros/${slug}/ler`),
    };
  } catch {
    return {};
  }
}

export default async function ReadBookPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let book: Book | null = null;
  let progress: ReadingProgress | null = null;
  let fileUrl: string | null = null;
  let userId: string | null = null;
  let hasPremium = false;
  let failed = false;

  try {
    const supabase = await createClient();
    const fetched = await getBookBySlug(supabase, slug);
    book = fetched ? localizeContent(fetched, locale) : null;

    if (book) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userId = user?.id ?? null;

      if (user) {
        const [subscription, reading] = await Promise.all([
          book.access === "premium"
            ? getActiveSubscription(supabase, user.id)
            : Promise.resolve(null),
          getBookProgress(supabase, user.id, book.id),
        ]);
        hasPremium = Boolean(subscription);
        progress = reading;
      }

      const allowed = Boolean(userId) && (book.access === "free" || hasPremium);
      if (allowed) {
        fileUrl = await getBookFileUrl(supabase, book.file_path);
      }
    }
  } catch {
    failed = true;
  }

  if (failed) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState
          title={dict.common.error}
          description={dict.common.errorDescription}
        />
      </div>
    );
  }

  if (!book) notFound();

  const shell = "mx-auto max-w-3xl px-4 py-16";

  if (!userId) {
    return (
      <div className={shell}>
        <EmptyState
          title={dict.books.loginToRead}
          description={dict.auth.loginSubtitle}
          icon={<Lock size={26} aria-hidden="true" />}
          action={
            <Link
              href={href("/entrar")}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition hover:bg-brand-600"
            >
              {dict.nav.login}
            </Link>
          }
        />
      </div>
    );
  }

  if (book.access === "premium" && !hasPremium) {
    return (
      <div className={shell}>
        <EmptyState
          title={dict.books.premiumToRead}
          description={dict.premium.subtitle}
          icon={<Crown size={26} aria-hidden="true" />}
          action={
            <Link
              href={href("/premium")}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition hover:bg-brand-600"
            >
              {dict.premium.subscribe}
            </Link>
          }
        />
      </div>
    );
  }

  if (!fileUrl) {
    return (
      <div className={shell}>
        <EmptyState
          title={dict.books.fileLoadError}
          description={dict.common.errorDescription}
          icon={<BookOpen size={26} aria-hidden="true" />}
        />
      </div>
    );
  }

  return (
    <Reader
      bookId={book.id}
      fileUrl={fileUrl}
      format={book.format}
      title={book.title}
      exitHref={href(`/livros/${book.slug}`)}
      initialProgress={progress?.progress ?? 0}
      initialLocation={progress?.location ?? null}
    />
  );
}
