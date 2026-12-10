import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { listAdminSubmissions } from "@/lib/submissions-data";
import type { ContentSubmission, SubmissionStatus } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { AdminErrorState } from "@/components/admin/admin-error";
import { SubmissionsTable } from "./components/submissions-table";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.submissions };
}

const filters = [
  { key: "all" },
  { key: "pending" },
  { key: "approved" },
  { key: "rejected" },
] as const;

export default async function AdminSubmissionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { locale } = await params;
  const { status } = await searchParams;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const activeStatus: SubmissionStatus | undefined =
    status === "pending" || status === "approved" || status === "rejected"
      ? status
      : undefined;

  const filterLabels: Record<string, string> = {
    all: dict.common.all,
    pending: dict.admin.statePending,
    approved: dict.admin.stateApproved,
    rejected: dict.admin.stateRejected,
  };

  let submissions: ContentSubmission[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    submissions = await listAdminSubmissions(supabase, {
      status: activeStatus,
    });
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader title={dict.admin.submissions} />

      <nav
        aria-label={dict.admin.status}
        className="mb-5 flex flex-wrap gap-2"
      >
        {filters.map((filter) => {
          const isActive =
            (filter.key === "all" && !activeStatus) ||
            filter.key === activeStatus;
          const queryString =
            filter.key === "all" ? "" : `?status=${filter.key}`;
          const href = `${localePath(locale, "/admin/submissoes")}${
            queryString ? `?${queryString}` : ""
          }`;
          return (
            <Link
              key={filter.key}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={
                isActive
                  ? "rounded-full bg-brand-500 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white"
                  : "rounded-full border border-white/10 bg-ink-900/60 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-mist-400 transition-colors hover:text-white"
              }
            >
              {filterLabels[filter.key]}
            </Link>
          );
        })}
      </nav>

      {failed ? (
        <AdminErrorState />
      ) : (
        <SubmissionsTable items={submissions} locale={locale} />
      )}
    </div>
  );
}
