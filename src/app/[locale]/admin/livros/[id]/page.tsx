import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import {
  getAdminBook,
  listAdminAuthors,
  listAdminGenres,
  type AdminBook,
} from "@/lib/admin-data";
import type { Author, Genre } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { AdminErrorState } from "@/components/admin/admin-error";
import { BookForm } from "../components/book-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.editBook };
}

export default async function AdminEditBookPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let book: AdminBook | null = null;
  let authors: Author[] = [];
  let genres: Genre[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    [book, authors, genres] = await Promise.all([
      getAdminBook(supabase, id),
      listAdminAuthors(supabase),
      listAdminGenres(supabase),
    ]);
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader
        title={book ? dict.admin.editBook : dict.admin.noRecords}
        back={{
          href: localePath(locale, "/admin/livros"),
          label: dict.admin.backToList,
        }}
      />
      {failed ? (
        <AdminErrorState />
      ) : !book ? (
        <AdminErrorState description={dict.errors.notFoundDescription} />
      ) : (
        <BookForm book={book} authors={authors} genres={genres} />
      )}
    </div>
  );
}
