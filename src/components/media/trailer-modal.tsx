"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { TrailerPlayer } from "@/components/player/trailer-player";
import { useDict } from "@/i18n/LocaleProvider";

type Props = {
  open: boolean;
  url: string | null;
  title: string;
  poster?: string | null;
  onClose: () => void;
};

export function TrailerModal({ open, url, title, poster, onClose }: Props) {
  const dict = useDict();

  useEffect(() => {
    if (!open) return;

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open || !url) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${dict.streaming.trailer} — ${title}`}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-400">
            {dict.streaming.trailer}
          </p>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            aria-label={dict.common.close}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <TrailerPlayer url={url} title={title} poster={poster} />
      </div>
    </div>
  );
}
