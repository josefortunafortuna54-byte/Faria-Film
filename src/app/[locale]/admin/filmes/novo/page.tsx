import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { listAdminGenres } from "@/lib/admin-data";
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
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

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
        title={dict.admin.newMovie}
        back={{ href: localePath(locale, "/admin/filmes"), label: dict.admin.backToList }}
      />
      {failed ? (
        <AdminErrorState />
      ) : (
        <MovieForm movie={null} genres={genres} />
      )}
    </div>
  );
}
