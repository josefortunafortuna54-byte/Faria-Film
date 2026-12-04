import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import {
  getAdminMovie,
  listAdminGenres,
  type AdminMovie,
} from "@/lib/admin-data";
import type { Genre } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { AdminErrorState } from "@/components/admin/admin-error";
import { MovieForm } from "../components/movie-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.editMovie };
}

export default async function AdminEditMoviePage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let movie: AdminMovie | null = null;
  let genres: Genre[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    [movie, genres] = await Promise.all([
      getAdminMovie(supabase, id),
      listAdminGenres(supabase),
    ]);
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader
        title={movie ? dict.admin.editMovie : dict.admin.noRecords}
        back={{
          href: localePath(locale, "/admin/filmes"),
          label: dict.admin.backToList,
        }}
      />
      {failed ? (
        <AdminErrorState />
      ) : !movie ? (
        <AdminErrorState description={dict.errors.notFoundDescription} />
      ) : (
        <MovieForm movie={movie} genres={genres} />
      )}
    </div>
  );
}
