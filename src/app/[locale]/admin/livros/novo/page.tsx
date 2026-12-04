import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { listAdminAuthors, listAdminGenres } from "@/lib/admin-data";
import type { Author, Genre } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { AdminErrorState } from "@/components/admin/admin-error";
import { BookForm } from "../components/book-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.newBook };
}

export default async function AdminNewBookPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let authors: Author[] = [];
  let genres: Genre[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    [authors, genres] = await Promise.all([
      listAdminAuthors(supabase),
      listAdminGenres(supabase),
    ]);
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader
        title={dict.admin.newBook}
        back={{ href: localePath(locale, "/admin/livros"), label: dict.admin.backToList }}
      />
      {failed ? (
        <AdminErrorState />
      ) : (
        <BookForm book={null} authors={authors} genres={genres} />
      )}
    </div>
  );
}
