"use client";

import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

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
  access,
  rating,
  progress,
  aspect = "portrait",
  priority = false,
}: Props) {
  return (
    <Link
      href={href}
      className="group block w-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-xl bg-ink-800 ring-1 ring-white/5 transition duration-300 group-hover:ring-brand-500/60 group-hover:-translate-y-0.5",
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
            className="object-cover transition-transform duration-500 group-hover:scale-105"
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
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-90" />

        {access && (
          <div className="absolute left-2 top-2">
            <Badge tone={access === "premium" ? "premium" : "free"}>
              {access === "premium" ? "Premium" : "Grátis"}
            </Badge>
          </div>
        )}

        {typeof rating === "number" && rating > 0 && (
          <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[11px] font-bold text-gold-400 backdrop-blur">
            <Star size={11} fill="currentColor" aria-hidden="true" />
            {rating.toFixed(1)}
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 p-3">
          <p className="line-clamp-2 text-sm font-semibold leading-tight text-white">
            {title}
          </p>
          {subtitle && (
            <p className="mt-0.5 line-clamp-1 text-xs text-mist-400">{subtitle}</p>
          )}
        </div>

        {typeof progress === "number" && progress > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
            <div
              className="h-full bg-brand-500"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        )}
      </div>
    </Link>
  );
}
