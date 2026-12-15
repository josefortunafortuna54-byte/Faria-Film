import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { listAdminPaymentProofs } from "@/lib/admin-data";
import type { PaymentProof } from "@/types/database";
import { signedProofUrl } from "@/lib/storage";
import { PageHeader } from "@/components/admin/page-header";
import { SearchBar } from "@/components/admin/search-bar";
import { AdminErrorState } from "@/components/admin/admin-error";
import { PaymentsTable, type ProofItem } from "./components/payments-table";
import { OnlinePaymentsTable } from "./components/online-payments-table";
import type { OnlinePayment } from "@/types/database";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.payments };
}

const filters = [
  { key: "all" },
  { key: "pending" },
  { key: "approved" },
  { key: "rejected" },
] as const;

export default async function AdminPaymentsPage({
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
  const activeStatus =
    status === "pending" || status === "approved" || status === "rejected"
      ? status
      : undefined;

  const filterLabels: Record<string, string> = {
    all: dict.common.all,
    pending: dict.admin.statePending,
    approved: dict.admin.stateApproved,
    rejected: dict.admin.stateRejected,
  };

  let items: ProofItem[] = [];
  let onlineItems: OnlinePayment[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    const proofs: PaymentProof[] = await listAdminPaymentProofs(supabase, {
      q: q?.trim() || undefined,
      status: activeStatus,
    });
    items = await Promise.all(
      proofs.map(async (proof) => ({
        proof,
        url: await signedProofUrl(supabase, proof.file_path),
      })),
    );

    const { data: onlineRows } = await supabase
      .from("online_payments")
      .select("*, profiles(display_name), plans(name)")
      .order("created_at", { ascending: false })
      .limit(50);
    onlineItems = (onlineRows ?? []) as OnlinePayment[];
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader title={dict.admin.payments} />

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchBar placeholder={dict.admin.searchUsers} />
        <nav
          aria-label={dict.admin.status}
          className="flex flex-wrap gap-2"
        >
          {filters.map((filter) => {
            const isActive =
              (filter.key === "all" && !activeStatus) ||
              filter.key === activeStatus;
            const filterParams = new URLSearchParams();
            if (q?.trim()) filterParams.set("q", q.trim());
            if (filter.key !== "all") filterParams.set("status", filter.key);
            const queryString = filterParams.toString();
            const href = `${localePath(locale, "/admin/pagamentos")}${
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
        <>
          <PaymentsTable items={items} locale={locale} />
          <section className="mt-8">
            <h2 className="text-lg font-semibold text-white">
              {dict.admin.paymentsOnline}
            </h2>
            <div className="mt-3">
              <OnlinePaymentsTable
                items={onlineItems}
                locale={locale}
                dict={dict}
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
