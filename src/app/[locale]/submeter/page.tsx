import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localizeGenres } from "@/i18n/content";
import { createClient } from "@/lib/supabase/server";
import { getGenres } from "@/lib/queries";
import type { Genre } from "@/types/database";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";
import { SubmitForm } from "./components/submit-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return {
    title: dict.submit.title,
    description: dict.submit.subtitle,
    alternates: localizedAlternates(locale, "/submeter"),
    openGraph: pageOpenGraph(locale, "/submeter"),
  };
}

export default async function SubmitPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let genres: Genre[] = [];
  try {
    const supabase = await createClient();
    genres = localizeGenres(await getGenres(supabase), dict.genres);
  } catch {
    genres = [];
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-8">
      <div className="animate-fade-in-up rounded-2xl border border-white/10 bg-ink-900/70 p-6 md:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 17V3" />
            <path d="m6 11 6 6 6-6" />
            <path d="M19 21H5" />
          </svg>
        </span>
        <h1 className="mt-4 text-2xl font-black tracking-tight text-white">
          {dict.submit.title}
        </h1>
        <p className="mt-1 text-sm text-mist-400">{dict.submit.subtitle}</p>

        <SubmitForm genres={genres} />
      </div>
    </div>
  );
}
