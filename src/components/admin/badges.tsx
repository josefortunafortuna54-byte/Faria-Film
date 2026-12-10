import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type {
  Access,
  MovieKind,
  PaymentProofStatus,
  PublishStatus,
  SubscriptionStatus,
} from "@/types/database";

export function AccessBadge({ access, labels }: { access: Access; labels: { free: string; premium: string } }) {
  return <Badge tone={access === "premium" ? "premium" : "free"}>{access === "premium" ? labels.premium : labels.free}</Badge>;
}

export function StatusBadge({
  status,
  labels,
}: {
  status: PublishStatus;
  labels: { published: string; draft: string };
}) {
  return (
    <Badge tone={status === "published" ? "success" : "neutral"}>
      {status === "published" ? labels.published : labels.draft}
    </Badge>
  );
}

export function FeaturedBadge({ featured, label }: { featured: boolean; label: string }) {
  if (!featured) return <span className="text-mist-500">—</span>;
  return (
    <span className="inline-flex items-center gap-1 text-gold-400">
      <Star size={14} fill="currentColor" aria-hidden="true" />
      <span className="text-xs font-semibold">{label}</span>
    </span>
  );
}

const kindTone: Record<MovieKind, "neutral" | "warning" | "premium"> = {
  film: "neutral",
  documentary: "warning",
  short: "premium",
};

export function MovieKindBadge({
  kind,
  labels,
}: {
  kind: MovieKind;
  labels: Record<MovieKind, string>;
}) {
  return <Badge tone={kindTone[kind]}>{labels[kind]}</Badge>;
}

export function PaymentStatusBadge({
  status,
  labels,
}: {
  status: PaymentProofStatus;
  labels: { pending: string; approved: string; rejected: string };
}) {
  const tone =
    status === "approved" ? "success" : status === "rejected" ? "danger" : "warning";
  const text =
    status === "approved" ? labels.approved : status === "rejected" ? labels.rejected : labels.pending;
  return <Badge tone={tone}>{text}</Badge>;
}

const subscriptionTone: Record<SubscriptionStatus, "success" | "warning" | "neutral" | "danger"> = {
  active: "success",
  pending: "warning",
  expired: "neutral",
  cancelled: "danger",
  rejected: "danger",
};

export function SubscriptionStatusBadge({
  status,
  labels,
}: {
  status: SubscriptionStatus;
  labels: Record<SubscriptionStatus, string>;
}) {
  return <Badge tone={subscriptionTone[status]}>{labels[status]}</Badge>;
}
