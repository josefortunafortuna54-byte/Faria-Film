import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { listAdminGenres } from "@/lib/admin-data";
import type { Genre } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { AdminErrorState } from "@/components/admin/admin-error";
import { GenresManager } from "./components/genres-manager";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.genres };
}

export default async function AdminGenresPage({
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
      <PageHeader title={dict.admin.genres} />
      {failed ? <AdminErrorState /> : <GenresManager genres={genres} />}
    </div>
  );
}
