import Link from "next/link";
import { CalendarDays, Crown, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/state";
import { formatDate, formatMoney, daysUntil } from "@/lib/format";
import { localePath } from "@/i18n/paths";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import type {
  OnlinePayment,
  PaymentProof,
  Subscription,
} from "@/types/database";

function subscriptionTone(status: Subscription["status"]) {
  if (status === "active") return "success" as const;
  if (status === "rejected") return "danger" as const;
  return "warning" as const;
}

function subscriptionLabel(status: Subscription["status"], dict: Dictionary) {
  if (status === "active") return dict.profile.active;
  if (status === "rejected") return dict.premium.rejected;
  if (status === "expired") return dict.premium.expired;
  if (status === "cancelled") return dict.premium.rejected;
  return dict.premium.pending;
}

function proofTone(status: PaymentProof["status"]) {
  if (status === "approved") return "success" as const;
  if (status === "rejected") return "danger" as const;
  return "warning" as const;
}

function proofLabel(status: PaymentProof["status"], dict: Dictionary) {
  if (status === "approved") return dict.premium.approved;
  if (status === "rejected") return dict.premium.rejected;
  return dict.premium.pending;
}

function onlineTone(status: OnlinePayment["status"]) {
  if (status === "completed") return "success" as const;
  if (status === "failed") return "danger" as const;
  return "warning" as const;
}

function onlineLabel(status: OnlinePayment["status"], dict: Dictionary) {
  if (status === "completed") return dict.checkout.payStatusCompleted;
  if (status === "failed") return dict.checkout.payStatusFailed;
  if (status === "expired") return dict.checkout.payStatusExpired;
  return dict.checkout.payStatusPending;
}

export function SubscriptionCard({
  dict,
  locale,
  active,
  pending,
  proofs,
  onlinePayments,
}: {
  dict: Dictionary;
  locale: Locale;
  active: Subscription | null;
  pending: Subscription[];
  proofs: PaymentProof[];
  onlinePayments: OnlinePayment[];
}) {
  const pendingSub = pending[0] ?? null;

  return (
    <>
      <section className="rounded-2xl border border-white/10 bg-ink-900/60 p-6">
        <div className="flex items-center gap-2">
          <Crown size={18} className="text-gold-400" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-white">
            {dict.profile.subscription}
          </h2>
        </div>

        <div className="mt-5">
          {active ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-mist-500">
                    {dict.profile.plan}
                  </p>
                  <p className="mt-1 text-base font-semibold text-white">
                    {active.plans?.name ?? "—"}
                  </p>
                </div>
                <Badge tone={subscriptionTone(active.status)}>
                  {subscriptionLabel(active.status, dict)}
                </Badge>
              </div>

              {active.plans && (
                <p className="text-sm text-mist-400">
                  {dict.checkout.amount}:{" "}
                  <span className="font-semibold text-white">
                    {formatMoney(active.plans.price, active.plans.currency)}
                  </span>
                </p>
              )}

              {active.expires_at && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/5 bg-ink-800/60 p-3">
                    <p className="flex items-center gap-1.5 text-xs text-mist-500">
                      <CalendarDays size={13} aria-hidden="true" />
                      {dict.premium.expiresIn}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {formatDate(active.expires_at, locale)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/5 bg-ink-800/60 p-3">
                    <p className="text-xs text-mist-500">
                      {dict.profile.status}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-success-400">
                      {daysUntil(active.expires_at)} {dict.profile.daysLeft}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : pendingSub ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-mist-500">
                    {dict.profile.plan}
                  </p>
                  <p className="mt-1 text-base font-semibold text-white">
                    {pendingSub.plans?.name ?? "—"}
                  </p>
                </div>
                <Badge tone="warning">{dict.premium.pending}</Badge>
              </div>
              <p className="text-sm text-mist-400">{dict.checkout.pendingInfo}</p>
              <Link
                href={localePath(
                  locale,
                  `/premium/checkout/${pendingSub.plan_id}`,
                )}
                className="inline-flex h-10 w-fit items-center gap-2 rounded-full bg-brand-500 px-5 text-sm font-bold text-white transition hover:bg-brand-600"
              >
                {dict.checkout.submit}
              </Link>
            </div>
          ) : (
            <EmptyState
              title={dict.profile.noSubscription}
              description={dict.premium.subtitle}
              icon={<Crown size={26} aria-hidden="true" />}
              action={
                <Link
                  href={localePath(locale, "/premium")}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-500 px-5 text-sm font-bold text-white transition hover:bg-brand-600"
                >
                  {dict.profile.viewPlans}
                </Link>
              }
            />
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-ink-900/60 p-6">
        <div className="flex items-center gap-2">
          <FileText size={18} className="text-brand-400" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-white">
            {dict.profile.proofs}
          </h2>
        </div>

        {proofs.length === 0 && onlinePayments.length === 0 ? (
          <p className="mt-4 text-sm text-mist-400">{dict.profile.noProofs}</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {proofs.map((proof) => (
              <li
                key={proof.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-ink-800/60 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {proof.plans?.name ?? dict.premium.paymentProof}
                  </p>
                  <p className="mt-0.5 text-xs text-mist-500">
                    {formatDate(proof.created_at, locale)}
                    {proof.reference ? ` · ${proof.reference}` : ""}
                  </p>
                  {proof.status === "rejected" && proof.rejection_reason && (
                    <p className="mt-1 text-xs text-brand-400">
                      {proof.rejection_reason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-white">
                    {formatMoney(proof.amount, proof.currency)}
                  </span>
                  <Badge tone={proofTone(proof.status)}>
                    {proofLabel(proof.status, dict)}
                  </Badge>
                </div>
              </li>
            ))}
            {onlinePayments.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-ink-800/60 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {payment.plans?.name ?? dict.premium.paymentProof}
                  </p>
                  <p className="mt-0.5 text-xs text-mist-500">
                    {formatDate(payment.created_at, locale)}
                    {" · "}
                    {payment.provider === "paypal"
                      ? dict.checkout.viaPayPal
                      : payment.provider === "stripe"
                        ? "Stripe"
                        : dict.checkout.viaMulticaixa}
                  </p>
                  {payment.status === "failed" && payment.failure_reason && (
                    <p className="mt-1 text-xs text-brand-400">
                      {payment.failure_reason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-white">
                    {formatMoney(payment.amount, payment.currency)}
                  </span>
                  <Badge tone={onlineTone(payment.status)}>
                    {onlineLabel(payment.status, dict)}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
