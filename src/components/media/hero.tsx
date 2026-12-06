"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { Clock, Play, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export type HeroItem = {
  id: string;
  title: string;
  imageUrl: string | null;
  href: string;
  year?: string | null;
  rating?: number | null;
  duration?: string | null;
  ageRating?: string | null;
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
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % items.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [items.length, paused]);

  if (items.length === 0) return null;

  const item = items[index];

  return (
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
        className="relative isolate overflow-hidden rounded-3xl ring-1 ring-white/5"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div className="relative h-[360px] w-full sm:h-[420px] lg:h-[460px]">
          {item.imageUrl ? (
            <Image
              key={item.id}
              src={item.imageUrl}
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 66vw"
              className="animate-ken-burns object-cover object-center"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-ink-800 via-ink-900 to-black" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
        </div>

        {items.length > 1 && (
          <div
            className="absolute left-5 top-5 z-10 flex items-center gap-2"
            role="tablist"
            aria-label={item.title}
          >
            {items.map((dot, i) => (
              <button
                key={dot.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${dot.title} ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "h-1.5 w-1.5 rounded-full transition-all duration-300 hover:bg-white/80",
                  i === index ? "bg-white" : "bg-white/30",
                )}
              />
            ))}
          </div>
        )}

        <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7 lg:p-9">
          <div key={item.id} className="max-w-xl animate-hero-in">
            {item.year && (
              <p className="text-sm font-medium text-mist-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                {item.year}
              </p>
            )}
            <h1 className="mt-1 text-3xl font-black leading-[1.05] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)] sm:text-4xl lg:text-5xl">
              {item.title}
            </h1>
            <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-mist-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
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
          </div>
        </div>

        <Link
          href={item.href}
          aria-label={item.title}
          className="absolute right-5 top-1/2 z-10 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:h-16 sm:w-16 lg:h-24 lg:w-24"
        >
          <Play
            size={28}
            className="h-6 w-6 sm:h-7 sm:w-7 lg:h-10 lg:w-10"
            fill="currentColor"
            aria-hidden="true"
          />
        </Link>
      </section>

      {aside}
    </div>
  );
}
