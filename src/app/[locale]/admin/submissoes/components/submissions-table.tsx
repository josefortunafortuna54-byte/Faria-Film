"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, X } from "lucide-react";
import { toast } from "sonner";
import type { ContentSubmission, SubmissionStatus } from "@/types/database";
import { useDict, useLocale } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import {
  approveSubmission,
  rejectSubmission,
} from "@/lib/actions/admin/submissions";
import { formatDate } from "@/lib/format";
import { Table, TH, TD, TR } from "@/components/admin/table";
import { PaymentStatusBadge } from "@/components/admin/badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/state";

function titleOf(submission: ContentSubmission): string {
  const payload = (submission.payload ?? {}) as Record<string, unknown>;
  const value = payload.title ?? payload.name;
  return typeof value === "string" && value.trim() ? value : "—";
}

function typeLabelKey(
  type: ContentSubmission["content_type"],
): "typeMovie" | "typeSeries" | "typeBook" | "typeAuthor" {
  if (type === "series") return "typeSeries";
  if (type === "book") return "typeBook";
  if (type === "author") return "typeAuthor";
  return "typeMovie";
}

export function SubmissionsTable({
  items,
  locale,
}: {
  items: ContentSubmission[];
  locale: string;
}) {
  const dict = useDict();
  const router = useRouter();

  const [openId, setOpenId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);

  const statusLabels: Record<SubmissionStatus, string> = {
    pending: dict.admin.statePending,
    approved: dict.admin.stateApproved,
    rejected: dict.admin.stateRejected,
  };

  async function onApprove(submission: ContentSubmission) {
    if (!window.confirm(dict.admin.approve)) return;
    setPendingId(submission.id);
    try {
      const result = await approveSubmission(submission.id);
      if (!result.ok) {
        const message = actionMessage(
          result,
          dict,
          dict.admin.alreadyProcessedSubmission,
        );
        toast.error(message);
        return;
      }
      toast.success(dict.admin.submissionApproved);
      router.refresh();
    } catch {
      toast.error(dict.admin.errorSave);
    } finally {
      setPendingId(null);
    }
  }

  async function onReject(submission: ContentSubmission) {
    setPendingId(submission.id);
    try {
      const result = await rejectSubmission(submission.id, reason);
      if (!result.ok) {
        const message = actionMessage(
          result,
          dict,
          dict.admin.alreadyProcessedSubmission,
        );
        toast.error(message);
        return;
      }
      toast.success(dict.admin.submissionRejected);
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
            <TH>{dict.admin.titleField}</TH>
            <TH>{dict.admin.contentType}</TH>
            <TH>{dict.admin.user}</TH>
            <TH>{dict.admin.submittedAt}</TH>
            <TH>{dict.admin.status}</TH>
            <TH className="text-right">{dict.admin.action}</TH>
          </tr>
        </thead>
        <tbody>
          {items.map((submission) => (
            <TR key={submission.id}>
              <TD>
                <span className="block max-w-48 truncate font-semibold text-white">
                  {titleOf(submission)}
                </span>
                {submission.status === "rejected" && submission.review_note && (
                  <span className="block max-w-56 truncate text-xs text-brand-400">
                    {dict.admin.rejectionReason}: {submission.review_note}
                  </span>
                )}
              </TD>
              <TD className="whitespace-nowrap">
                {dict.admin[typeLabelKey(submission.content_type)]}
              </TD>
              <TD>
                <span className="block max-w-40 truncate">
                  {submission.profiles?.display_name ?? dict.admin.user}
                </span>
              </TD>
              <TD className="whitespace-nowrap">
                {formatDate(submission.created_at, locale)}
              </TD>
              <TD>
                <PaymentStatusBadge
                  status={submission.status}
                  labels={statusLabels}
                />
              </TD>
              <TD>
                <span className="flex flex-col items-end gap-2">
                  <span className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      aria-label={dict.admin.viewSubmission}
                      title={dict.admin.viewSubmission}
                      onClick={() =>
                        setOpenId(
                          openId === submission.id ? null : submission.id,
                        )
                      }
                      className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-white/30 hover:text-white"
                    >
                      <Eye size={15} aria-hidden="true" />
                    </button>
                    {submission.status === "pending" && (
                      <>
                        <button
                          type="button"
                          aria-label={dict.admin.approve}
                          title={dict.admin.approve}
                          disabled={pendingId === submission.id}
                          onClick={() => onApprove(submission)}
                          className="flex size-9 items-center justify-center rounded-lg border border-success-500/40 text-success-400 transition-colors hover:bg-success-500/15 disabled:opacity-50"
                        >
                          <Check size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={dict.admin.reject}
                          title={dict.admin.reject}
                          disabled={pendingId === submission.id}
                          onClick={() => {
                            setRejectingId(
                              rejectingId === submission.id
                                ? null
                                : submission.id,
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
                  {rejectingId === submission.id && (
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
                        disabled={pendingId === submission.id}
                        onClick={() => onReject(submission)}
                      >
                        {pendingId === submission.id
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

      {openId && (
        <SubmissionDetail
          submission={items.find((item) => item.id === openId) ?? null}
          onClose={() => setOpenId(null)}
          typeLabel={dict.admin[typeLabelKey(
            items.find((item) => item.id === openId)?.content_type ??
              "movie",
          )]}
        />
      )}
    </div>
  );
}

function SubmissionDetail({
  submission,
  onClose,
  typeLabel,
}: {
  submission: ContentSubmission | null;
  onClose: () => void;
  typeLabel: string;
}) {
  const dict = useDict();
  const locale = useLocale();
  if (!submission) return null;

  const payload = (submission.payload ?? {}) as Record<string, unknown>;
  const entries = Object.entries(payload).filter(
    ([, value]) =>
      value !== null &&
      value !== undefined &&
      value !== "" &&
      !(Array.isArray(value) && value.length === 0),
  );

  return (
    <div
      role="dialog"
      aria-label={dict.admin.viewSubmission}
      className="rounded-2xl border border-white/10 bg-ink-900/80 p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">
            {typeof payload.title === "string" || typeof payload.name === "string"
              ? String(payload.title ?? payload.name)
              : typeLabel}
          </h2>
          <p className="text-xs text-mist-500">
            {typeLabel} · {submission.profiles?.display_name ?? dict.admin.user}{" "}
            · {formatDate(submission.created_at, locale)}
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          {dict.common.close}
        </Button>
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {entries.map(([key, value]) => (
          <div key={key} className="min-w-0">
            <dt className="text-xs font-bold uppercase tracking-wide text-mist-500">
              {key}
            </dt>
            <dd className="break-words text-sm text-mist-300">
              {Array.isArray(value)
                ? value.join(", ")
                : typeof value === "object"
                  ? JSON.stringify(value)
                  : String(value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
