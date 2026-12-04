"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, X } from "lucide-react";
import { toast } from "sonner";
import type { PaymentProof } from "@/types/database";
import { useDict } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { approvePayment, rejectPayment } from "@/lib/actions/admin/billing";
import { formatDate, formatMoney } from "@/lib/format";
import { Table, TH, TD, TR } from "@/components/admin/table";
import { PaymentStatusBadge } from "@/components/admin/badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/state";

export type ProofItem = {
  proof: PaymentProof;
  url: string | null;
};

export function PaymentsTable({
  items,
  locale,
}: {
  items: ProofItem[];
  locale: string;
}) {
  const dict = useDict();
  const router = useRouter();

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);

  const statusLabels = {
    pending: dict.admin.statePending,
    approved: dict.admin.stateApproved,
    rejected: dict.admin.stateRejected,
  };

  async function onApprove(proof: PaymentProof) {
    if (!window.confirm(dict.admin.approve)) return;
    setPendingId(proof.id);
    try {
      const result = await approvePayment(proof.id);
      if (!result.ok) {
        const message = actionMessage(
          result,
          dict,
          dict.admin.alreadyProcessed,
        );
        toast.error(message);
        return;
      }
      toast.success(dict.admin.approved);
      router.refresh();
    } catch {
      toast.error(dict.admin.errorSave);
    } finally {
      setPendingId(null);
    }
  }

  async function onReject(proof: PaymentProof) {
    setPendingId(proof.id);
    try {
      const result = await rejectPayment(proof.id, reason);
      if (!result.ok) {
        const message = actionMessage(
          result,
          dict,
          dict.admin.alreadyProcessed,
        );
        toast.error(message);
        return;
      }
      toast.success(dict.admin.rejected);
      setRejectingId(null);
      setReason("");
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
    <div className="flex flex-col gap-4">
      <Table>
        <thead>
          <tr>
            <TH>{dict.admin.user}</TH>
            <TH>{dict.admin.plan}</TH>
            <TH>{dict.admin.amount}</TH>
            <TH>{dict.admin.reference}</TH>
            <TH>{dict.admin.submittedAt}</TH>
            <TH>{dict.admin.status}</TH>
            <TH className="text-right">{dict.admin.action}</TH>
          </tr>
        </thead>
        <tbody>
          {items.map(({ proof, url }) => (
            <TR key={proof.id}>
              <TD>
                <span className="block max-w-40 truncate font-semibold text-white">
                  {proof.profiles?.display_name ?? dict.admin.user}
                </span>
                {proof.rejection_reason && proof.status === "rejected" && (
                  <span className="block max-w-52 truncate text-xs text-brand-400">
                    {dict.admin.rejectionReason}: {proof.rejection_reason}
                  </span>
                )}
              </TD>
              <TD>{proof.plans?.name ?? "—"}</TD>
              <TD className="whitespace-nowrap font-semibold text-white">
                {formatMoney(proof.amount, proof.currency)}
              </TD>
              <TD>
                <span className="block max-w-32 truncate">
                  {proof.reference ?? "—"}
                </span>
              </TD>
              <TD className="whitespace-nowrap">
                {formatDate(proof.created_at, locale)}
              </TD>
              <TD>
                <PaymentStatusBadge status={proof.status} labels={statusLabels} />
              </TD>
              <TD>
                <span className="flex flex-col items-end gap-2">
                  <span className="flex items-center justify-end gap-2">
                    {url && (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={dict.admin.viewProof}
                        title={dict.admin.viewProof}
                        className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-white/30 hover:text-white"
                      >
                        <Eye size={15} aria-hidden="true" />
                      </a>
                    )}
                    {proof.status === "pending" && (
                      <>
                        <button
                          type="button"
                          aria-label={dict.admin.approve}
                          title={dict.admin.approve}
                          disabled={pendingId === proof.id}
                          onClick={() => onApprove(proof)}
                          className="flex size-9 items-center justify-center rounded-lg border border-success-500/40 text-success-400 transition-colors hover:bg-success-500/15 disabled:opacity-50"
                        >
                          <Check size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={dict.admin.reject}
                          title={dict.admin.reject}
                          disabled={pendingId === proof.id}
                          onClick={() => {
                            setRejectingId(
                              rejectingId === proof.id ? null : proof.id,
                            );
                            setReason("");
                          }}
                          className="flex size-9 items-center justify-center rounded-lg border border-brand-500/40 text-brand-400 transition-colors hover:bg-brand-500/15 disabled:opacity-50"
                        >
                          <X size={15} aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </span>
                  {rejectingId === proof.id && (
                    <span className="flex w-full min-w-56 items-center gap-2">
                      <Input
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={dict.admin.rejectPrompt}
                        maxLength={300}
                        className="h-9 min-w-40 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={pendingId === proof.id}
                        onClick={() => onReject(proof)}
                      >
                        {pendingId === proof.id
                          ? dict.common.loading
                          : dict.admin.reject}
                      </Button>
                    </span>
                  )}
                </span>
              </TD>
            </TR>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
