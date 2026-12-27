"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { Clapperboard, Clock, Info, Play, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDict } from "@/i18n/LocaleProvider";
import { TrailerModal } from "./trailer-modal";

export type HeroItem = {
  id: string;
  title: string;
  imageUrl: string | null;
  href: string;
  year?: string | null;
  rating?: number | null;
  duration?: string | null;
  ageRating?: string | null;
  synopsis?: string | null;
  kind?: "movie" | "series";
  genreNames?: string[];
  trailerUrl?: string | null;
  access?: "free" | "premium" | null;
};

export function Hero({
  items,
  aside,
  className,
}: {
  items: HeroItem[];
  aside?: ReactNode;
  className?: string;
}) {
  const dict = useDict();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [trailerIndex, setTrailerIndex] = useState<number | null>(null);
  const trailerOpen = trailerIndex === index;

  useEffect(() => {
    if (items.length <= 1 || paused || trailerOpen) return;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % items.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [items.length, paused, trailerOpen]);

  if (items.length === 0) return null;

  const item = items[index];
  const genres = item.genreNames ?? [];

  return (
    <>
      <div
        className={cn(
          "grid gap-5 lg:gap-6",
          aside
            ? "lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]"
            : "",
          className,
        )}
      >
        <section
          aria-label={item.title}
          className="relative isolate flex min-h-[340px] flex-col overflow-hidden rounded-3xl ring-1 ring-white/5 xl:min-h-[420px]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
        >
          <div className="absolute inset-0 overflow-hidden">
            {items.map((slide, i) => (
              <div
                key={slide.id}
                aria-hidden={i !== index}
                className={cn(
                  "absolute inset-0 transition-opacity duration-[900ms] ease-out",
                  i === index ? "opacity-100" : "opacity-0",
                )}
              >
                {slide.imageUrl ? (
                  <Image
                    src={slide.imageUrl}
                    alt=""
                    fill
                    preload={i === 0}
                    sizes="(max-width: 1024px) 100vw, 66vw"
                    className={cn(
                      "object-cover object-center",
                      i === index && "animate-ken-burns",
                    )}
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-ink-800 via-ink-900 to-black" />
                )}
              </div>
            ))}

            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.92),transparent_75%)]" />
            <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
            <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_18%_85%,rgba(225,29,46,0.20),transparent_70%)]" />
            <div className="film-grain absolute inset-0" />
            <div className="vignette absolute inset-0" />
          </div>

          {items.length > 1 && (
            <div
              className="absolute inset-x-5 top-5 z-20 flex items-center gap-2 sm:inset-x-7 sm:top-7 lg:inset-x-9 lg:top-9"
              role="tablist"
              aria-label={dict.home.featured}
            >
              {items.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`${slide.title} ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className="relative h-[3px] flex-1 rounded-full bg-white/25 before:absolute before:inset-x-0 before:-bottom-5 before:-top-5 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <span
                    className={cn(
                      "absolute inset-y-0 left-0 block rounded-full bg-white",
                      i < index && "right-0",
                      i > index && "w-0",
                      i === index && "animate-hero-progress",
                    )}
                    style={
                      i === index
                        ? { animationPlayState: paused ? "paused" : "running" }
                        : undefined
                    }
                  />
                </button>
              ))}
            </div>
          )}

          <div className="relative z-10 flex flex-1 flex-col justify-end p-5 sm:p-6 lg:p-7">
            <div key={item.id} className="max-w-2xl animate-hero-in">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.2em]">
                <span className="text-brand-400">{dict.home.featured}</span>
                <span className="text-white/30" aria-hidden="true">
                  /
                </span>
                <span className="text-mist-300">
                  {item.kind === "series"
                    ? dict.streaming.series
                    : dict.streaming.movies}
                </span>
                {item.access && (
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.16em]",
                      item.access === "premium"
                        ? "bg-gold-400 text-black"
                        : "bg-white text-black",
                    )}
                  >
                    {item.access === "premium"
                      ? dict.common.premium
                      : dict.common.free}
                  </span>
                )}
                {genres.length > 0 && (
                  <span className="normal-case tracking-normal text-white/55">
                    {genres.join(" · ")}
                  </span>
                )}
              </div>

              <h2 className="mt-3 line-clamp-2 font-display text-4xl leading-[0.95] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-5xl xl:text-6xl">
                {item.title}
              </h2>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-mist-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                {item.year && <span>{item.year}</span>}
                {typeof item.rating === "number" && item.rating > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Star
                      size={15}
                      className="text-gold-400"
                      fill="currentColor"
                      aria-hidden="true"
                    />
                    {item.rating.toFixed(1)}
                  </span>
                )}
                {item.duration && (
                  <span className="flex items-center gap-1.5">
                    <Clock size={15} aria-hidden="true" />
                    {item.duration}
                  </span>
                )}
                {item.ageRating && (
                  <span className="rounded border border-white/40 px-1.5 py-0.5 text-xs font-bold text-white">
                    {item.ageRating}
                  </span>
                )}
              </div>

              {item.synopsis && (
                <p className="mt-4 line-clamp-2 max-w-xl text-sm leading-relaxed text-mist-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-base">
                  {item.synopsis}
                </p>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={item.href}
                  className="inline-flex h-12 items-center gap-2.5 rounded-full bg-white px-7 text-sm font-bold text-black transition hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <Play size={16} fill="currentColor" aria-hidden="true" />
                  {dict.home.watchNow}
                </Link>

                {item.trailerUrl ? (
                  <button
                    type="button"
                    onClick={() => setTrailerIndex(index)}
                    className="inline-flex h-12 items-center gap-2.5 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    <Clapperboard size={16} aria-hidden="true" />
                    {dict.streaming.trailer}
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    className="inline-flex h-12 items-center gap-2.5 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    <Info size={16} aria-hidden="true" />
                    {dict.home.moreInfo}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {aside}
      </div>

      <TrailerModal
        open={trailerOpen}
        url={item.trailerUrl ?? null}
        title={item.title}
        poster={item.imageUrl}
        onClose={() => setTrailerIndex(null)}
      />
    </>
  );
}
