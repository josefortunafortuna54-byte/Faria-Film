import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { localizedLanguages } from "@/lib/seo";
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

type ContentItem = {
  path: string;
  priority: number;
  lastModified?: Date;
};

async function publishedContent(
  table: "movies" | "series" | "books",
  prefix: string,
): Promise<ContentItem[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from(table)
    .select("slug, updated_at")
    .eq("status", "published");
  if (error || !data) return [];
  return data.map((row: { slug: string; updated_at: string | null }) => ({
    path: `${prefix}/${row.slug}`,
    priority: 0.6,
    lastModified: row.updated_at ? new Date(row.updated_at) : undefined,
  }));
}

async function contentItems(): Promise<ContentItem[]> {
  try {
    const [movies, series, books] = await Promise.all([
      publishedContent("movies", "/filmes"),
      publishedContent("series", "/series"),
      publishedContent("books", "/livros"),
    ]);
    return [...movies, ...series, ...books];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteBaseUrl();
  const content = await contentItems();

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const { path, priority, changeFrequency } of STATIC_PATHS) {
      entries.push({
        url: `${base}${localePath(locale, path)}`,
        changeFrequency,
        priority,
        alternates: { languages: localizedLanguages(path) },
      });
    }

    for (const { path, priority, lastModified } of content) {
      entries.push({
        url: `${base}${localePath(locale, path)}`,
        changeFrequency: "weekly",
        priority,
        lastModified,
        alternates: { languages: localizedLanguages(path) },
      });
    }
  }

  return entries;
}
