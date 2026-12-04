import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { getAdminSeriesTree } from "@/lib/admin-data";
import { PageHeader } from "@/components/admin/page-header";
import { AdminErrorState } from "@/components/admin/admin-error";
import { SeasonsManager } from "../../components/seasons-manager";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.manageSeasons };
}

export default async function AdminSeriesSeasonsPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let tree: Awaited<ReturnType<typeof getAdminSeriesTree>> | null = null;
  let failed = false;
  try {
    const supabase = await createClient();
    tree = await getAdminSeriesTree(supabase, id);
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader
        title={dict.admin.manageSeasons}
        description={tree?.series?.title}
        back={{
          href: localePath(locale, "/admin/series"),
          label: dict.admin.backToList,
        }}
      />
      {failed ? (
        <AdminErrorState />
      ) : !tree?.series ? (
        <AdminErrorState description={dict.errors.notFoundDescription} />
      ) : (
        <SeasonsManager series={tree.series} seasons={tree.seasons} />
      )}
    </div>
  );
}
