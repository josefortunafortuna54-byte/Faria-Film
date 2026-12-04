import type { ReactNode } from "react";
import { Inbox, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 bg-ink-900/60 px-6 py-14 text-center",
        className,
      )}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink-700 text-mist-400">
        {icon ?? <Inbox size={26} aria-hidden="true" />}
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-base font-semibold text-white">{title}</p>
        {description && (
          <p className="max-w-sm text-sm text-mist-400">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel = "Retry",
  className,
}: {
  title: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-brand-500/30 bg-brand-500/5 px-6 py-14 text-center",
        className,
      )}
      role="alert"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
        <TriangleAlert size={26} aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-base font-semibold text-white">{title}</p>
        {description && (
          <p className="max-w-sm text-sm text-mist-400">{description}</p>
        )}
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
