"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, UserCog } from "lucide-react";
import { toast } from "sonner";
import type { AdminSubscription } from "@/lib/admin-data";
import type { Profile } from "@/types/database";
import { useDict } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { getUserEmails, setUserRole } from "@/lib/actions/admin/users";
import { formatDate } from "@/lib/format";
import { Table, TH, TD, TR } from "@/components/admin/table";
import { SubscriptionStatusBadge } from "@/components/admin/badges";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/state";

export function UsersTable({
  profiles,
  subscriptions,
  currentUserId,
  locale,
}: {
  profiles: Profile[];
  subscriptions: AdminSubscription[];
  currentUserId: string;
  locale: string;
}) {
  const dict = useDict();
  const router = useRouter();

  const [emails, setEmails] = useState<Record<string, string> | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getUserEmails()
      .then((result) => {
        if (!cancelled) setEmails(result);
      })
      .catch(() => {
        if (!cancelled) setEmails({});
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const subscriptionLabels = {
    pending: dict.admin.statePending,
    active: dict.admin.stateActive,
    expired: dict.admin.stateExpired,
    rejected: dict.admin.stateRejected,
    cancelled: dict.admin.stateCancelled,
  };

  function subscriptionFor(userId: string): AdminSubscription | null {
    return subscriptions.find((sub) => sub.user_id === userId) ?? null;
  }

  async function onToggleRole(profile: Profile) {
    const nextRole = profile.role === "admin" ? "user" : "admin";
    setPendingId(profile.id);
    try {
      const result = await setUserRole(profile.id, nextRole);
      if (!result.ok) {
        toast.error(actionMessage(result, dict));
        return;
      }
      toast.success(nextRole === "admin" ? dict.admin.promoted : dict.admin.reverted);
      router.refresh();
    } catch {
      toast.error(dict.admin.errorSave);
    } finally {
      setPendingId(null);
    }
  }

  if (profiles.length === 0) {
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
          <TH>{dict.admin.name}</TH>
          <TH>{dict.admin.email}</TH>
          <TH>{dict.admin.role}</TH>
          <TH>{dict.admin.subscription}</TH>
          <TH>{dict.admin.createdAt}</TH>
          <TH className="text-right">{dict.admin.action}</TH>
        </tr>
      </thead>
      <tbody>
        {profiles.map((profile) => {
          const subscription = subscriptionFor(profile.id);
          const isSelf = profile.id === currentUserId;
          const isAdmin = profile.role === "admin";

          return (
            <TR key={profile.id}>
              <TD>
                <span className="block max-w-44 truncate font-semibold text-white">
                  {profile.display_name ?? "—"}
                </span>
                {isSelf && (
                  <span className="text-xs text-mist-500">{dict.admin.user}</span>
                )}
              </TD>
              <TD>
                {emails === null ? (
                  <Skeleton className="h-4 w-40" />
                ) : (
                  <span className="block max-w-52 truncate">
                    {emails[profile.id] ?? "—"}
                  </span>
                )}
              </TD>
              <TD>
                <Badge tone={isAdmin ? "premium" : "neutral"}>
                  {isAdmin ? dict.admin.roleAdmin : dict.admin.roleUser}
                </Badge>
              </TD>
              <TD>
                {subscription ? (
                  <span className="flex flex-col gap-1">
                    <span className="text-white">
                      {subscription.plans?.name ?? "—"}
                    </span>
                    <SubscriptionStatusBadge
                      status={subscription.status}
                      labels={subscriptionLabels}
                    />
                    {subscription.expires_at && (
                      <span className="text-xs text-mist-500">
                        {dict.admin.expiresAt}{" "}
                        {formatDate(subscription.expires_at, locale)}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-mist-500">{dict.admin.noSubscription}</span>
                )}
              </TD>
              <TD>{formatDate(profile.created_at, locale)}</TD>
              <TD>
                <span className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant={isAdmin ? "outline" : "secondary"}
                    disabled={isSelf || pendingId === profile.id}
                    title={isSelf ? dict.admin.roleUser : undefined}
                    onClick={() => onToggleRole(profile)}
                  >
                    {isAdmin ? (
                      <UserCog size={14} aria-hidden="true" />
                    ) : (
                      <ShieldCheck size={14} aria-hidden="true" />
                    )}
                    {isAdmin ? dict.admin.revert : dict.admin.promote}
                  </Button>
                </span>
              </TD>
            </TR>
          );
        })}
      </tbody>
    </Table>
  );
}
