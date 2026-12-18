"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import { BookOpen, Calendar, Clock, Play, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { extractYouTubeId } from "@/lib/format";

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
  previewUrl?: string | null;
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

const YT_THUMB =
  /^(https:\/\/i\.ytimg\.com\/vi\/[A-Za-z0-9_-]+\/)(hqdefault|sddefault|maxresdefault|mqdefault)\.jpg$/;

/**
 * `hqdefault.jpg` é 480x360 com barras pretas — tenta primeiro a variante
 * 16:9 em alta resolução e cai para as anteriores se não existir.
 */
function thumbCandidates(src: string): string[] {
  const match = src.match(YT_THUMB);
  if (!match) return [src];
  const base = match[1];
  return [
    `${base}maxresdefault.jpg`,
    `${base}sddefault.jpg`,
    `${base}hqdefault.jpg`,
    `${base}mqdefault.jpg`,
  ];
}

/** As variantes 4:3 (sddefault/hqdefault) têm barras de letterbox a recortar. */
function hasLetterbox(src: string): boolean {
  return /\/(sddefault|hqdefault)\.jpg$/.test(src);
}

function youtubeId(url: string): string | null {
  return extractYouTubeId(url);
}

const hoverRingStyle: CSSProperties = {
  padding: "2px",
  background:
    "linear-gradient(140deg, rgba(244,63,77,0.95), rgba(251,191,36,0.45) 50%, rgba(255,255,255,0.25) 100%)",
  WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
  maskComposite: "exclude",
};

function Thumb({
  imageUrl,
  title,
  priority,
}: {
  imageUrl: string;
  title: string;
  priority: boolean;
}) {
  const candidates = useMemo(() => thumbCandidates(imageUrl), [imageUrl]);
  const [idx, setIdx] = useState(0);
  const active = candidates[Math.min(idx, candidates.length - 1)];
  const letterbox = hasLetterbox(active);

  function advance() {
    setIdx((current) =>
      current < candidates.length - 1 ? current + 1 : current,
    );
  }

  return (
    <span
      className={cn(
        "absolute inset-0 overflow-hidden",
        letterbox && "scale-[1.34]",
      )}
    >
      <Image
        key={active}
        src={active}
        alt={title}
        fill
        preload={priority}
        quality={85}
        sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 16vw"
        className="object-cover transition-all duration-500 group-hover:scale-110 group-hover:brightness-110"
        onLoad={(event) => {
          if (event.currentTarget.naturalWidth < 200) advance();
        }}
        onError={advance}
      />
    </span>
  );
}

export function MediaCard({
  href,
  title,
  subtitle,
  imageUrl,
  previewUrl,
  rating,
  progress,
  aspect = "portrait",
  priority = false,
  subtitleIcon = "calendar",
}: Props) {
  const Icon = subtitleIcons[subtitleIcon];
  const [hovered, setHovered] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canPreview = aspect !== "book" && Boolean(previewUrl) && !previewFailed;
  const ytId = canPreview && previewUrl ? youtubeId(previewUrl) : null;
  const isDirectVideo = canPreview && !ytId;
  const showPreview = hovered && previewReady && canPreview;

  function clearHoverTimer() {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  }

  function handleEnter() {
    if (typeof window !== "undefined" && window.matchMedia && !window.matchMedia("(hover: hover)").matches) {
      return;
    }
    setHovered(true);
    clearHoverTimer();
    hoverTimer.current = setTimeout(() => setPreviewReady(true), 350);
  }

  function handleLeave() {
    setHovered(false);
    setPreviewReady(false);
    clearHoverTimer();
  }

  useEffect(() => () => clearHoverTimer(), []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (showPreview && isDirectVideo) {
      const play = video.play();
      if (play && typeof play.catch === "function") play.catch(() => {});
    } else {
      video.pause();
      try {
        video.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }, [showPreview, isDirectVideo]);

  return (
    <Link
      href={href}
      className="group block w-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onFocus={handleEnter}
      onBlur={handleLeave}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-xl bg-ink-800 shadow-lg shadow-black/40 ring-1 ring-white/10 transition duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.8)] group-hover:ring-white/25 group-focus-visible:-translate-y-1",
          aspects[aspect],
        )}
      >
          {imageUrl ? (
            <Thumb
              key={imageUrl}
              imageUrl={imageUrl}
              title={title}
              priority={priority}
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

          {showPreview && isDirectVideo && previewUrl ? (
            <video
              ref={videoRef}
              src={previewUrl}
              muted
              loop
              autoPlay
              playsInline
              preload="metadata"
              onError={() => setPreviewFailed(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              aria-hidden="true"
            />
          ) : null}
          {showPreview && ytId ? (
            <span className="pointer-events-none absolute inset-0 overflow-hidden bg-black" aria-hidden="true">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${ytId}&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&fs=0`}
                title=""
                tabIndex={-1}
                loading="lazy"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[140%] w-[185%] -translate-x-1/2 -translate-y-1/2"
                allow="autoplay; encrypted-media; picture-in-picture"
              />
            </span>
          ) : null}

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(105deg,transparent_35%,rgba(255,255,255,0.28)_50%,transparent_65%)] opacity-0 transition-[transform,opacity] duration-[900ms] ease-out group-hover:translate-x-full group-hover:opacity-100"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={hoverRingStyle}
          />

          <div
            className={cn(
              "absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity duration-300",
              showPreview ? "opacity-0" : "opacity-0 group-hover:opacity-100",
            )}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-black shadow-xl transition-transform duration-300 group-hover:scale-110">
              {aspect === "book" ? (
                <BookOpen size={20} aria-hidden="true" />
              ) : (
                <Play size={20} fill="currentColor" aria-hidden="true" />
              )}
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
