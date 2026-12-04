import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { listAdminAuthors, type ListOptions } from "@/lib/admin-data";
import type { Author } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { LinkButton } from "@/components/admin/link-button";
import { SearchBar } from "@/components/admin/search-bar";
import { AdminErrorState } from "@/components/admin/admin-error";
import { AuthorsTable } from "./components/authors-table";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.authors };
}

export default async function AdminAuthorsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  const { q } = await searchParams;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let items: Author[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    const options: ListOptions = { q: q?.trim() || undefined };
    items = await listAdminAuthors(supabase, options);
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader
        title={dict.admin.authors}
        action={
          <LinkButton href={localePath(locale, "/admin/autores/novo")}>
            <Plus size={16} aria-hidden="true" />
            {dict.admin.newAuthor}
          </LinkButton>
        }
      />

      <div className="mb-5">
        <SearchBar placeholder={dict.admin.searchByName} />
      </div>

      {failed ? <AdminErrorState /> : <AuthorsTable items={items} />}
    </div>
  );
}
