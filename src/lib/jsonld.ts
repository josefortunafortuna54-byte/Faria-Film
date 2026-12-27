import type { Locale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";

const SCHEMA = "https://schema.org";

export type JsonLd = Record<string, unknown>;

type BreadcrumbItem = { name: string; path: string };

/** `PT1H30M` a partir de minutos (ISO 8601 duration). */
export function isoDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours > 0) return `PT${hours}H${rest > 0 ? `${rest}M` : ""}`;
  return `PT${Math.round(minutes)}M`;
}

/** Home > Filmes > Título (ou equivalente). `path` é relativo ao locale. */
export function breadcrumbJsonLd(
  locale: Locale,
  items: readonly BreadcrumbItem[],
): JsonLd {
  return {
    "@context": SCHEMA,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(localePath(locale, item.path)),
    })),
  };
}

/** WebSite + SearchAction (pesquisa interna) — páginas de início. */
export function websiteJsonLd(locale: Locale): JsonLd {
  const searchUrl = absoluteUrl(
    localePath(locale, "/pesquisa?q={search_term_string}"),
  );
  return {
    "@context": SCHEMA,
    "@type": "WebSite",
    name: SITE_NAME,
    url: absoluteUrl(localePath(locale, "/")),
    inLanguage: locale,
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: searchUrl },
      "query-input": "required name=search_term_string",
    },
  };
}

type MediaInput = {
  locale: Locale;
  slug: string;
  path: string;
  title: string;
  description?: string | null;
  image?: string | null;
  releaseYear?: number | null;
  genres?: readonly string[];
};

/** `Movie` (filmes). Sem `aggregateRating`: o rating é interno, não é média de reviews. */
export function movieJsonLd(input: MediaInput & {
  durationMinutes?: number | null;
}): JsonLd {
  const jsonLd: JsonLd = {
    "@context": SCHEMA,
    "@type": "Movie",
    name: input.title,
    url: absoluteUrl(localePath(input.locale, input.path)),
    inLanguage: input.locale,
  };
  if (input.description) jsonLd.description = input.description;
  if (input.image) jsonLd.image = input.image;
  if (input.releaseYear) jsonLd.dateCreated = String(input.releaseYear);
  if (input.durationMinutes) jsonLd.duration = isoDuration(input.durationMinutes);
  if (input.genres && input.genres.length > 0) jsonLd.genre = [...input.genres];
  return jsonLd;
}

/** `TVSeries`. */
export function tvSeriesJsonLd(input: MediaInput): JsonLd {
  const jsonLd: JsonLd = {
    "@context": SCHEMA,
    "@type": "TVSeries",
    name: input.title,
    url: absoluteUrl(localePath(input.locale, input.path)),
    inLanguage: input.locale,
  };
  if (input.description) jsonLd.description = input.description;
  if (input.image) jsonLd.image = input.image;
  if (input.releaseYear) jsonLd.dateCreated = String(input.releaseYear);
  if (input.genres && input.genres.length > 0) jsonLd.genre = [...input.genres];
  return jsonLd;
}

/** `Book` (livros digitais da biblioteca). */
export function bookJsonLd(input: MediaInput & {
  author?: string | null;
  pages?: number | null;
  publisher?: string | null;
  publishedAt?: string | null;
  language?: string | null;
}): JsonLd {
  const jsonLd: JsonLd = {
    "@context": SCHEMA,
    "@type": "Book",
    name: input.title,
    url: absoluteUrl(localePath(input.locale, input.path)),
    bookFormat: `${SCHEMA}/EBook`,
  };
  if (input.description) jsonLd.description = input.description;
  if (input.image) jsonLd.image = input.image;
  if (input.author) {
    jsonLd.author = { "@type": "Person", name: input.author };
  }
  if (input.pages) jsonLd.numberOfPages = input.pages;
  if (input.publisher) {
    jsonLd.publisher = { "@type": "Organization", name: input.publisher };
  }
  if (input.publishedAt) jsonLd.datePublished = input.publishedAt.slice(0, 10);
  if (input.language) jsonLd.inLanguage = input.language;
  return jsonLd;
}
