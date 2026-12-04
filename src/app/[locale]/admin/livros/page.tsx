import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { listAdminBooks, type AdminBook } from "@/lib/admin-data";
import { PageHeader } from "@/components/admin/page-header";
import { LinkButton } from "@/components/admin/link-button";
import { SearchBar } from "@/components/admin/search-bar";
import { AdminErrorState } from "@/components/admin/admin-error";
import { BooksTable } from "./components/books-table";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.books };
}

export default async function AdminBooksPage({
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

  let items: AdminBook[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    items = await listAdminBooks(supabase, { q: q?.trim() || undefined });
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader
        title={dict.admin.books}
        action={
          <LinkButton href={localePath(locale, "/admin/livros/novo")}>
            <Plus size={16} aria-hidden="true" />
            {dict.admin.newBook}
          </LinkButton>
        }
      />

      <div className="mb-5">
        <SearchBar />
      </div>

      {failed ? <AdminErrorState /> : <BooksTable items={items} />}
    </div>
  );
}
