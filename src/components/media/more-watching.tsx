"use client";

import Link from "next/link";
import Image from "next/image";
import { BookOpen, Calendar, Clock, Play, type LucideIcon } from "lucide-react";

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
}: {
  items: MoreWatchingItem[];
  title: string;
}) {
  if (items.length === 0) return null;

  return (
    <aside className="flex min-w-0 flex-col" aria-label={title}>
      <h2 className="mb-4 px-1 text-lg font-bold text-white md:text-xl">{title}</h2>
      <div className="flex flex-col gap-4">
        {items.map((item) => {
          const Icon = kindIcon[item.kind ?? "video"];
          return (
            <Link
              key={item.id}
              href={item.href}
              className="group flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
            >
              <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-ink-800 ring-1 ring-white/10 sm:w-36">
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
                    <Play size={14} fill="currentColor" aria-hidden="true" />
                  </span>
                </span>
                {typeof item.progress === "number" && item.progress > 0 && (
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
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
