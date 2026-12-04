import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { listAdminSubscriptions, type AdminSubscription } from "@/lib/admin-data";
import { PageHeader } from "@/components/admin/page-header";
import { SearchBar } from "@/components/admin/search-bar";
import { AdminErrorState } from "@/components/admin/admin-error";
import { SubscriptionsTable } from "./components/subscriptions-table";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.subscriptions };
}

const filters = [
  { key: "all" },
  { key: "pending" },
  { key: "active" },
  { key: "expired" },
  { key: "cancelled" },
  { key: "rejected" },
] as const;

export default async function AdminSubscriptionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { locale } = await params;
  const { q, status } = await searchParams;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  const validStatuses = [
    "pending",
    "active",
    "expired",
    "cancelled",
    "rejected",
  ] as const;
  const activeStatus = validStatuses.find((value) => value === status);

  const filterLabels: Record<string, string> = {
    all: dict.common.all,
    pending: dict.admin.statePending,
    active: dict.admin.stateActive,
    expired: dict.admin.stateExpired,
    cancelled: dict.admin.stateCancelled,
    rejected: dict.admin.stateRejected,
  };

  let items: AdminSubscription[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    items = await listAdminSubscriptions(supabase, {
      q: q?.trim() || undefined,
      status: activeStatus,
    });
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader title={dict.admin.subscriptions} />

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchBar placeholder={dict.admin.searchUsers} />
        <nav aria-label={dict.admin.status} className="flex flex-wrap gap-2">
          {filters.map((filter) => {
            const isActive =
              (filter.key === "all" && !activeStatus) ||
              filter.key === activeStatus;
            const filterParams = new URLSearchParams();
            if (q?.trim()) filterParams.set("q", q.trim());
            if (filter.key !== "all") filterParams.set("status", filter.key);
            const queryString = filterParams.toString();
            const href = `${localePath(locale, "/admin/subscricoes")}${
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
      </div>

      {failed ? (
        <AdminErrorState />
      ) : (
        <SubscriptionsTable items={items} locale={locale} />
      )}
    </div>
  );
}
