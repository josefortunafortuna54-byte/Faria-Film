"use client";

import Link from "next/link";
import Image from "next/image";
import { Play } from "lucide-react";
import { SectionHeader } from "./row";

export type ContinueItem = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string | null;
  progress: number;
  href: string;
};

export function ContinueWatching({
  items,
  title,
  seeAllLabel,
  href,
  className,
}: {
  items: ContinueItem[];
  title: string;
  seeAllLabel: string;
  href: string;
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <section className={className} aria-label={title}>
      <SectionHeader title={title} href={href} linkLabel={seeAllLabel} />
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className="group flex items-center gap-3 rounded-xl border border-white/5 bg-ink-900/80 p-2.5 transition hover:border-white/15 hover:bg-ink-800"
            >
              <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-ink-700 sm:w-32">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt=""
                    fill
                    sizes="128px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Play size={18} className="text-white/40" aria-hidden="true" />
                  </div>
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                  <Play size={22} fill="white" className="text-white" aria-hidden="true" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{item.title}</p>
                <p className="truncate text-xs text-mist-400">{item.subtitle}</p>
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${Math.min(100, Math.max(0, item.progress))}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-mist-400">
                    {Math.round(item.progress)}%
                  </span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
