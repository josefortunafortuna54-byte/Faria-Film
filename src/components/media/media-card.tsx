"use client";

import Link from "next/link";
import Image from "next/image";
import { BookOpen, Calendar, Clock, Play, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export type SubtitleIconKey = "calendar" | "clock" | "book";

const subtitleIcons: Record<SubtitleIconKey, typeof Calendar> = {
  calendar: Calendar,
  clock: Clock,
  book: BookOpen,
};

type Props = {
  href: string;
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  access?: "free" | "premium" | null;
  rating?: number | null;
  progress?: number | null;
  aspect?: "portrait" | "landscape" | "book";
  priority?: boolean;
  subtitleIcon?: SubtitleIconKey;
};

const aspects = {
  portrait: "aspect-[2/3]",
  landscape: "aspect-video",
  book: "aspect-[2/3]",
};

export function MediaCard({
  href,
  title,
  subtitle,
  imageUrl,
  rating,
  progress,
  aspect = "portrait",
  priority = false,
  subtitleIcon = "calendar",
}: Props) {
  const Icon = subtitleIcons[subtitleIcon];

  return (
    <Link
      href={href}
      className="group block w-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-xl bg-ink-800 shadow-lg shadow-black/40 ring-1 ring-white/10 transition duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.8)] group-hover:ring-white/25 group-focus-visible:-translate-y-1",
          aspects[aspect],
        )}
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={title}
            fill
            priority={priority}
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 16vw"
            className="object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink-700 via-ink-800 to-ink-900"
            aria-hidden="true"
          >
            <span className="text-3xl font-black text-white/10">
              {title.charAt(0).toUpperCase()}
            </span>
          </div>
        )}

        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-black shadow-xl transition-transform duration-300 group-hover:scale-110">
            <Play size={20} fill="currentColor" aria-hidden="true" />
          </span>
        </div>

        {typeof progress === "number" && progress > 0 && (
          <div className="absolute inset-x-0 bottom-0 z-20 h-1 bg-white/20">
            <div
              className="h-full bg-brand-500"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-center gap-2.5 text-xs text-mist-400">
        {subtitle && (
          <span className="flex min-w-0 items-center gap-1 truncate">
            <Icon size={12} className="shrink-0" aria-hidden="true" />
            {subtitle}
          </span>
        )}
        {typeof rating === "number" && rating > 0 && (
          <span className="flex shrink-0 items-center gap-1 text-gold-400">
            <Star size={11} fill="currentColor" aria-hidden="true" />
            {rating.toFixed(1)}
          </span>
        )}
      </div>

      <p className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-white transition-colors group-hover:text-mist-100">
        {title}
      </p>
    </Link>
  );
}
