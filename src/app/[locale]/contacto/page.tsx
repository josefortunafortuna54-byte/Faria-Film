import type { Metadata } from "next";
import { Mail, Info, Phone } from "lucide-react";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { company } from "@/lib/company";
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
    title: dict.legal.contact.title,
    alternates: localizedAlternates(locale, "/contacto"),
    openGraph: pageOpenGraph(locale, "/contacto"),
  };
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

      <div className="mt-8 space-y-3">
        {company.phone && (
          <a
            href={`tel:${company.phone.replace(/\s+/g, "")}`}
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-ink-900/60 p-5 transition-colors hover:border-brand-500/40"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
              <Phone size={18} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-xs uppercase tracking-wide text-mist-500">
                {page.phone}
              </span>
              <span className="block text-sm font-semibold text-white">
                {company.phone}
              </span>
            </span>
          </a>
        )}
        {company.supportEmail && (
          <a
            href={`mailto:${company.supportEmail}`}
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-ink-900/60 p-5 transition-colors hover:border-brand-500/40"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
              <Mail size={18} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-xs uppercase tracking-wide text-mist-500">
                {page.email}
              </span>
              <span className="block text-sm font-semibold text-white">
                {company.supportEmail}
              </span>
            </span>
          </a>
        )}
      </div>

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
