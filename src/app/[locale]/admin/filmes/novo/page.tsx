import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { listAdminGenres } from "@/lib/admin-data";
import { parseMovieKind } from "@/lib/format";
import type { Genre } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { AdminErrorState } from "@/components/admin/admin-error";
import { MovieForm } from "../components/movie-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.newMovie };
}

export default async function AdminNewMoviePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tipo?: string }>;
}) {
  const { locale } = await params;
  const { tipo } = await searchParams;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const kind = parseMovieKind(tipo) ?? "film";
  const kindTitle = {
    film: dict.admin.newMovie,
    documentary: dict.admin.newDocumentary,
    short: dict.admin.newShort,
  }[kind];

  let genres: Genre[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    genres = await listAdminGenres(supabase);
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader
        title={kindTitle}
        back={{ href: localePath(locale, "/admin/filmes"), label: dict.admin.backToList }}
      />
      {failed ? (
        <AdminErrorState />
      ) : (
        <MovieForm movie={null} genres={genres} defaultKind={kind} />
      )}
    </div>
  );
}
