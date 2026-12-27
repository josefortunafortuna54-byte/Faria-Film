import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return {
    title: dict.legal.privacy.title,
    alternates: localizedAlternates(locale, "/privacidade"),
    openGraph: pageOpenGraph(locale, "/privacidade"),
  };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const page = dict.legal.privacy;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-8">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
        <ShieldCheck size={22} aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-3xl font-black tracking-tight text-white">
        {page.title}
      </h1>
      <p className="mt-2 text-sm text-mist-500">{page.updated}</p>
      <p className="mt-6 leading-relaxed text-mist-300">{page.intro}</p>

      <div className="mt-8 flex flex-col gap-6">
        {page.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-lg font-semibold text-white">
              {section.heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-mist-400">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
