import { Badge } from "@/components/ui/badge";
import { formatDate, formatMoney } from "@/lib/format";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import type { OnlinePayment, OnlinePaymentStatus } from "@/types/database";

function statusLabel(status: OnlinePaymentStatus, dict: Dictionary) {
  if (status === "completed") return dict.admin.stateCompleted;
  if (status === "failed") return dict.admin.stateFailed;
  if (status === "expired") return dict.admin.stateExpired;
  return dict.admin.statePending;
}

function statusTone(status: OnlinePaymentStatus) {
  if (status === "completed") return "success" as const;
  if (status === "failed") return "danger" as const;
  return "warning" as const;
}

function providerLabel(payment: OnlinePayment, dict: Dictionary) {
  if (payment.provider === "paypal") return dict.admin.providerPaypal;
  if (payment.provider === "stripe") return dict.admin.providerStripe;
  return dict.admin.providerMulticaixa;
}

export function OnlinePaymentsTable({
  items,
  locale,
  dict,
}: {
  items: OnlinePayment[];
  locale: Locale;
  dict: Dictionary;
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-white/10 bg-ink-900/60 px-4 py-6 text-sm text-mist-400">
        {dict.admin.noOnlinePayments}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-ink-900/60">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-white/5 text-xs font-semibold uppercase tracking-wider text-mist-500">
            <th className="px-4 py-3">{dict.admin.createdAt}</th>
            <th className="px-4 py-3">{dict.admin.user}</th>
            <th className="px-4 py-3">{dict.admin.plan}</th>
            <th className="px-4 py-3">{dict.admin.method}</th>
            <th className="px-4 py-3">{dict.admin.amount}</th>
            <th className="px-4 py-3">{dict.admin.reference}</th>
            <th className="px-4 py-3">{dict.admin.status}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((payment) => (
            <tr
              key={payment.id}
              className="border-b border-white/5 last:border-0"
            >
              <td className="px-4 py-3 text-mist-400">
                {formatDate(payment.created_at, locale)}
              </td>
              <td className="px-4 py-3 text-white">
                {payment.profiles?.display_name ?? "—"}
              </td>
              <td className="px-4 py-3 text-white">
                {payment.plans?.name ?? "—"}
              </td>
              <td className="px-4 py-3 text-mist-300">
                {providerLabel(payment, dict)}
              </td>
              <td className="px-4 py-3 font-semibold text-white">
                {formatMoney(payment.amount, payment.currency)}
              </td>
              <td className="max-w-[160px] truncate px-4 py-3 font-mono text-xs text-mist-400">
                {payment.provider_ref}
              </td>
              <td className="px-4 py-3">
                <Badge tone={statusTone(payment.status)}>
                  {statusLabel(payment.status, dict)}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
