import type { Metadata } from "next";
import { Mail, Info } from "lucide-react";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.legal.contact.title };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const page = dict.legal.contact;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-8">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
        <Mail size={22} aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-3xl font-black tracking-tight text-white">
        {page.title}
      </h1>
      <p className="mt-6 leading-relaxed text-mist-300">{page.intro}</p>

      <div className="mt-8 flex items-start gap-3 rounded-2xl border border-white/10 bg-ink-900/60 p-5">
        <Info
          size={18}
          className="mt-0.5 shrink-0 text-gold-400"
          aria-hidden="true"
        />
        <p className="text-sm leading-relaxed text-mist-400">{page.note}</p>
      </div>
    </div>
  );
}
