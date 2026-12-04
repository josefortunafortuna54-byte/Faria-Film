"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, TimerOff } from "lucide-react";
import { toast } from "sonner";
import type { AdminSubscription } from "@/lib/admin-data";
import type { SubscriptionStatus } from "@/types/database";
import { useDict } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { setSubscriptionStatus } from "@/lib/actions/admin/billing";
import { daysUntil, formatDate } from "@/lib/format";
import { Table, TH, TD, TR } from "@/components/admin/table";
import { SubscriptionStatusBadge } from "@/components/admin/badges";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/state";

export function SubscriptionsTable({
  items,
  locale,
}: {
  items: AdminSubscription[];
  locale: string;
}) {
  const dict = useDict();
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const statusLabels = {
    pending: dict.admin.statePending,
    active: dict.admin.stateActive,
    expired: dict.admin.stateExpired,
    rejected: dict.admin.stateRejected,
    cancelled: dict.admin.stateCancelled,
  };

  const toastFor: Record<SubscriptionStatus, string> = {
    pending: dict.admin.saveSuccess,
    active: dict.admin.activated,
    expired: dict.admin.expiredToast,
    rejected: dict.admin.rejected,
    cancelled: dict.admin.cancelledToast,
  };

  async function onChange(subscription: AdminSubscription, status: SubscriptionStatus) {
    setPendingId(subscription.id);
    try {
      const result = await setSubscriptionStatus(subscription.id, status);
      if (!result.ok) {
        toast.error(actionMessage(result, dict));
        return;
      }
      toast.success(toastFor[status]);
      router.refresh();
    } catch {
      toast.error(dict.admin.errorSave);
    } finally {
      setPendingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title={dict.admin.noRecords}
        description={dict.admin.noRecordsDescription}
      />
    );
  }

  return (
    <Table>
      <thead>
        <tr>
          <TH>{dict.admin.user}</TH>
          <TH>{dict.admin.plan}</TH>
          <TH>{dict.admin.status}</TH>
          <TH>{dict.admin.startsAt}</TH>
          <TH>{dict.admin.expiresAt}</TH>
          <TH className="text-right">{dict.admin.action}</TH>
        </tr>
      </thead>
      <tbody>
        {items.map((subscription) => {
          const busy = pendingId === subscription.id;
          const expired =
            subscription.status === "expired" ||
            (subscription.expires_at !== null &&
              new Date(subscription.expires_at).getTime() < now);

          return (
            <TR key={subscription.id}>
              <TD>
                <span className="block max-w-40 truncate font-semibold text-white">
                  {subscription.profiles?.display_name ?? dict.admin.user}
                </span>
              </TD>
              <TD>
                <span className="block max-w-36 truncate">
                  {subscription.plans?.name ?? "—"}
                </span>
              </TD>
              <TD>
                <SubscriptionStatusBadge
                  status={subscription.status}
                  labels={statusLabels}
                />
              </TD>
              <TD className="whitespace-nowrap">
                {subscription.starts_at
                  ? formatDate(subscription.starts_at, locale)
                  : "—"}
              </TD>
              <TD className="whitespace-nowrap">
                {subscription.expires_at ? (
                  <span className="flex flex-col">
                    <span>{formatDate(subscription.expires_at, locale)}</span>
                    {subscription.status === "active" && (
                      <span className="text-xs text-mist-500">
                        {daysUntil(subscription.expires_at)} {dict.admin.daysLeft}
                      </span>
                    )}
                    {expired && subscription.status === "active" && (
                      <span className="text-xs text-gold-400">
                        {dict.admin.stateExpired}
                      </span>
                    )}
                  </span>
                ) : (
                  "—"
                )}
              </TD>
              <TD>
                <span className="flex flex-wrap items-center justify-end gap-2">
                  {subscription.status !== "active" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => onChange(subscription, "active")}
                    >
                      <CheckCircle2 size={14} aria-hidden="true" />
                      {dict.admin.activate}
                    </Button>
                  )}
                  {subscription.status === "active" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => onChange(subscription, "expired")}
                    >
                      <TimerOff size={14} aria-hidden="true" />
                      {dict.admin.expire}
                    </Button>
                  )}
                  {(subscription.status === "active" ||
                    subscription.status === "pending") && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      className="text-brand-400 hover:text-brand-500"
                      onClick={() => onChange(subscription, "cancelled")}
                    >
                      <Ban size={14} aria-hidden="true" />
                      {dict.admin.cancelSubscription}
                    </Button>
                  )}
                </span>
              </TD>
            </TR>
          );
        })}
      </tbody>
    </Table>
  );
}
