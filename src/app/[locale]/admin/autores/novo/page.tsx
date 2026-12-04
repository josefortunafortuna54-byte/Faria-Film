import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { PageHeader } from "@/components/admin/page-header";
import { AuthorForm } from "../components/author-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.newAuthor };
}

export default async function AdminNewAuthorPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  return (
    <div>
      <PageHeader
        title={dict.admin.newAuthor}
        back={{
          href: localePath(locale, "/admin/autores"),
          label: dict.admin.backToList,
        }}
      />
      <AuthorForm author={null} />
    </div>
  );
}
