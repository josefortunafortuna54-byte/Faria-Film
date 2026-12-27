import type { Metadata } from "next";
import { locales, type Locale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { siteBaseUrl } from "@/lib/site";

// O Next 16 já não exporta `OpenGraph` a partir de "next" — deriva do Metadata.
type OpenGraph = NonNullable<Metadata["openGraph"]>;

/** Nome do site usado em og:site_name e JSON-LD. */
export const SITE_NAME = "Cinebooktunnel";

/** Imagem OG/Twitter 1200×630 (gerada por scripts/generate-og-cover.js). */
export const OG_IMAGE = {
  url: "/og-cover.png",
  width: 1200,
  height: 630,
  alt: SITE_NAME,
};

const HREFLANG: Record<Locale, string> = {
  pt: "pt",
  en: "en",
  es: "es",
  fr: "fr",
};

const OG_LOCALE: Record<Locale, string> = {
  pt: "pt_PT",
  en: "en_US",
  es: "es_ES",
  fr: "fr_FR",
};

/** Locale do Open Graph (ex.: pt_PT) para `openGraph.locale`. */
export function ogLocale(locale: Locale): string {
  return OG_LOCALE[locale];
}

/** URL absoluta a partir de um caminho relativo (para JSON-LD/og:url). */
export function absoluteUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${siteBaseUrl()}${normalized}`;
}

/**
 * Canonical self-referencing + hreflang cruzado (4 locales + x-default = pt).
 * Caminhos relativos: o Next resolve contra `metadataBase` do layout.
 */
export function localizedAlternates(locale: Locale, path: string): {
  canonical: string;
  languages: Record<string, string>;
} {
  const languages: Record<string, string> = {};
  for (const item of locales) {
    languages[HREFLANG[item]] = localePath(item, path);
  }
  languages["x-default"] = localePath("pt", path);
  return { canonical: localePath(locale, path), languages };
}

/** Mesmos hreflang de `localizedAlternates`, mas em URLs absolutas (sitemap/JSON-LD). */
export function localizedLanguages(path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const item of locales) {
    languages[HREFLANG[item]] = absoluteUrl(localePath(item, path));
  }
  languages["x-default"] = absoluteUrl(localePath("pt", path));
  return languages;
}

/**
 * `openGraph` completo de página. O `openGraph` do layout é substituído (não
 * faz merge) quando a página define o seu — por isso aqui vão siteName, type,
 * locale e images juntos com o `url` da página.
 */
export function pageOpenGraph(
  locale: Locale,
  path: string,
  extra: { title?: string; description?: string } = {},
): OpenGraph {
  const openGraph: OpenGraph = {
    type: "website",
    url: absoluteUrl(localePath(locale, path)),
    locale: ogLocale(locale),
    siteName: SITE_NAME,
    images: [{ ...OG_IMAGE }],
    ...extra,
  };
  return openGraph;
}
