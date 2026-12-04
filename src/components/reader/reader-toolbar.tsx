"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useDict } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

type ReaderToolbarProps = {
  exitHref: string;
  title: string;
  progress: number;
  controls?: ReactNode;
};

export function ReaderToolbar({
  exitHref,
  title,
  progress,
  controls,
}: ReaderToolbarProps) {
  const dict = useDict();
  const pct = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div className="sticky top-0 z-30 border-b border-white/10 bg-ink-900/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-3 md:px-6">
        <Link
          href={exitHref}
          className="flex h-9 shrink-0 items-center gap-2 rounded-full border border-white/10 bg-ink-800 px-3 text-xs font-semibold text-mist-300 transition-colors hover:border-white/30 hover:text-white"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span className="hidden sm:inline">{dict.books.exitReader}</span>
        </Link>

        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
          {title}
        </p>

        {controls && (
          <div className="flex shrink-0 items-center gap-1.5">{controls}</div>
        )}

        <span className="w-11 shrink-0 text-right text-xs font-bold text-mist-400">
          {pct}%
        </span>
      </div>

      <div className="h-0.5 w-full bg-white/10" aria-hidden="true">
        <div
          className="h-full bg-brand-500 transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function ReaderControlButton({
  onClick,
  label,
  disabled,
  className,
  children,
}: {
  onClick: () => void;
  label: string;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-ink-800 text-mist-300 transition-colors hover:border-white/30 hover:text-white disabled:pointer-events-none disabled:opacity-40",
        className,
      )}
    >
      {children}
    </button>
  );
}
