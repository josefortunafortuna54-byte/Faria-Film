import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { getAdminAuthor } from "@/lib/admin-data";
import type { Author } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { AdminErrorState } from "@/components/admin/admin-error";
import { AuthorForm } from "../components/author-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.editAuthor };
}

export default async function AdminEditAuthorPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let author: Author | null = null;
  let failed = false;
  try {
    const supabase = await createClient();
    author = await getAdminAuthor(supabase, id);
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader
        title={author ? dict.admin.editAuthor : dict.admin.noRecords}
        back={{
          href: localePath(locale, "/admin/autores"),
          label: dict.admin.backToList,
        }}
      />
      {failed ? (
        <AdminErrorState />
      ) : !author ? (
        <AdminErrorState description={dict.errors.notFoundDescription} />
      ) : (
        <AuthorForm author={author} />
      )}
    </div>
  );
}
