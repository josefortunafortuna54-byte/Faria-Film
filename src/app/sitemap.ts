import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { siteBaseUrl } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

const STATIC_PATHS: Array<{ path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }> = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/filmes", priority: 0.8, changeFrequency: "daily" },
  { path: "/series", priority: 0.8, changeFrequency: "daily" },
  { path: "/livros", priority: 0.8, changeFrequency: "daily" },
  { path: "/pesquisa", priority: 0.6, changeFrequency: "weekly" },
  { path: "/premium", priority: 0.7, changeFrequency: "weekly" },
  { path: "/contacto", priority: 0.5, changeFrequency: "yearly" },
  { path: "/privacidade", priority: 0.3, changeFrequency: "yearly" },
  { path: "/termos", priority: 0.3, changeFrequency: "yearly" },
];

async function publishedSlugs(table: "movies" | "series" | "books"): Promise<string[]> {
  const admin = createAdminClient();
  const { data, error } = await admin.from(table).select("slug").eq("status", "published");
  if (error || !data) return [];
  return data.map((row) => row.slug as string);
}

async function contentSlugs() {
  try {
    const [movies, series, books] = await Promise.all([
      publishedSlugs("movies"),
      publishedSlugs("series"),
      publishedSlugs("books"),
    ]);
    return { movies, series, books };
  } catch {
    return { movies: [], series: [], books: [] };
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteBaseUrl();
  const { movies, series, books } = await contentSlugs();

  const contentByPath = new Map<string, Array<{ path: string; priority: number }>>([
    ["/filmes", movies.map((slug) => ({ path: `/filmes/${slug}`, priority: 0.6 }))],
    ["/series", series.map((slug) => ({ path: `/series/${slug}`, priority: 0.6 }))],
    ["/livros", books.map((slug) => ({ path: `/livros/${slug}`, priority: 0.6 }))],
  ]);

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const { path, priority, changeFrequency } of STATIC_PATHS) {
      entries.push({
        url: `${base}${localePath(locale, path)}`,
        changeFrequency,
        priority,
      });
    }

    for (const items of contentByPath.values()) {
      for (const { path, priority } of items) {
        entries.push({
          url: `${base}${localePath(locale, path)}`,
          changeFrequency: "weekly",
          priority,
        });
      }
    }
  }

  return entries;
}
