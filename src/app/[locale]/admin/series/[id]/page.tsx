import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListVideo } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import {
  getAdminSeries,
  listAdminGenres,
  type AdminSeries,
} from "@/lib/admin-data";
import type { Genre } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { LinkButton } from "@/components/admin/link-button";
import { AdminErrorState } from "@/components/admin/admin-error";
import { SeriesForm } from "../components/series-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.editSeries };
}

export default async function AdminEditSeriesPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let series: AdminSeries | null = null;
  let genres: Genre[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    [series, genres] = await Promise.all([
      getAdminSeries(supabase, id),
      listAdminGenres(supabase),
    ]);
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader
        title={series ? dict.admin.editSeries : dict.admin.noRecords}
        back={{
          href: localePath(locale, "/admin/series"),
          label: dict.admin.backToList,
        }}
        action={
          series ? (
            <LinkButton
              href={localePath(locale, `/admin/series/${series.id}/temporadas`)}
              variant="secondary"
            >
              <ListVideo size={16} aria-hidden="true" />
              {dict.admin.manageSeasons}
            </LinkButton>
          ) : undefined
        }
      />
      {failed ? (
        <AdminErrorState />
      ) : !series ? (
        <AdminErrorState description={dict.errors.notFoundDescription} />
      ) : (
        <SeriesForm series={series} genres={genres} />
      )}
    </div>
  );
}
