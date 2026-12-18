"use client";

import Link from "next/link";
import Image from "next/image";
import {
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  Play,
  type LucideIcon,
} from "lucide-react";
import { useDict } from "@/i18n/LocaleProvider";

export type MoreWatchingItem = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string | null;
  href: string;
  kind?: "video" | "book" | "meta";
  progress?: number | null;
};

const kindIcon: Record<NonNullable<MoreWatchingItem["kind"]>, LucideIcon> = {
  video: Clock,
  book: BookOpen,
  meta: Calendar,
};

export function MoreWatching({
  items,
  title,
  href,
}: {
  items: MoreWatchingItem[];
  title: string;
  href?: string;
}) {
  const dict = useDict();

  if (items.length === 0) return null;

  return (
    <aside
      className="no-scrollbar min-w-0 max-h-[340px] overflow-y-auto rounded-3xl border border-white/10 bg-ink-900/60 p-4 backdrop-blur xl:max-h-[420px]"
      aria-label={title}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="min-w-0 font-display text-xl leading-tight text-white md:text-2xl">
          {title}
        </h2>
        {href && (
          <Link
            href={href}
            className="group flex shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-400 transition-colors hover:text-white"
          >
            {dict.home.seeAll}
            <ChevronRight
              size={13}
              className="transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {items.map((item) => {
          const Icon = kindIcon[item.kind ?? "video"];
          return (
            <Link
              key={item.id}
              href={item.href}
              className="group flex items-center gap-3 rounded-xl transition-transform duration-300 hover:translate-x-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
            >
              <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-ink-800 ring-1 ring-white/15 transition duration-300 group-hover:ring-brand-400/60 sm:w-32">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt=""
                    fill
                    sizes="144px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink-700 to-ink-900">
                    <Play size={20} className="text-white/30" aria-hidden="true" />
                  </div>
                )}
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/40 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110 group-hover:bg-black/70">
                    {item.kind === "book" ? (
                      <BookOpen size={14} aria-hidden="true" />
                    ) : (
                      <Play size={14} fill="currentColor" aria-hidden="true" />
                    )}
                  </span>
                </span>
                {typeof item.progress === "number" && item.progress > 0 && (
                  <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/30">
                    <div
                      className="h-full bg-brand-500"
                      style={{ width: `${Math.min(100, Math.max(0, item.progress))}%` }}
                    />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white transition-colors group-hover:text-mist-100">
                  {item.title}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-mist-400">
                  <Icon size={12} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.subtitle}</span>
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
