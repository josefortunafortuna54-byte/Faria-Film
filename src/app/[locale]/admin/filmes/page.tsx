import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { listAdminMovies, type AdminMovie } from "@/lib/admin-data";
import { parseMovieKind } from "@/lib/format";
import type { MovieKind } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { LinkButton } from "@/components/admin/link-button";
import { SearchBar } from "@/components/admin/search-bar";
import { AdminErrorState } from "@/components/admin/admin-error";
import { MoviesTable } from "./components/movies-table";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.movies };
}

export default async function AdminMoviesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; tipo?: string }>;
}) {
  const { locale } = await params;
  const { q, tipo } = await searchParams;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const kind = parseMovieKind(tipo);

  let movies: AdminMovie[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    movies = await listAdminMovies(supabase, {
      q: q?.trim() || undefined,
      kind,
    });
  } catch {
    failed = true;
  }

  const hrefFor = (nextKind?: MovieKind) => {
    const query = new URLSearchParams();
    if (q?.trim()) query.set("q", q.trim());
    if (nextKind) query.set("tipo", nextKind);
    const qs = query.toString();
    return localePath(locale, `/admin/filmes${qs ? `?${qs}` : ""}`);
  };

  const tabs: { key: string; label: string; kind?: MovieKind }[] = [
    { key: "all", label: dict.admin.tabAll },
    { key: "film", label: dict.admin.kindFilm, kind: "film" },
    { key: "documentary", label: dict.admin.kindDocumentary, kind: "documentary" },
    { key: "short", label: dict.admin.kindShort, kind: "short" },
  ];

  const newLabel = {
    film: dict.admin.newMovie,
    documentary: dict.admin.newDocumentary,
    short: dict.admin.newShort,
    undefined: dict.admin.newMovie,
  }[kind ?? "undefined"];

  return (
    <div>
      <PageHeader
        title={dict.admin.movies}
        action={
          <LinkButton href={localePath(locale, `/admin/filmes/novo?tipo=${kind ?? "film"}`)}>
            <Plus size={16} aria-hidden="true" />
            {newLabel}
          </LinkButton>
        }
      />

      <nav
        aria-label={dict.admin.kind}
        className="mb-5 flex flex-wrap gap-2"
      >
        {tabs.map((tab) => {
          const active = (tab.kind ?? undefined) === kind;
          return (
            <Link
              key={tab.key}
              href={hrefFor(tab.kind)}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "rounded-full border border-brand-500 bg-brand-500 px-4 py-1.5 text-sm font-semibold text-white"
                  : "rounded-full border border-white/10 px-4 py-1.5 text-sm font-medium text-mist-300 transition hover:border-white/30 hover:text-white"
              }
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <div className="mb-5">
        <SearchBar />
      </div>

      {failed ? <AdminErrorState /> : <MoviesTable movies={movies} kind={kind} />}
    </div>
  );
}
