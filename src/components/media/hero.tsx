"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Info, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type HeroItem = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  href: string;
  meta: string[];
  access?: "free" | "premium" | null;
  watchLabel: string;
  infoLabel: string;
};

export function Hero({ items }: { items: HeroItem[] }) {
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
    <section
      aria-label="Destaques"
      className="relative isolate overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="relative h-[68vh] min-h-[440px] w-full md:h-[75vh]">
        {item.imageUrl ? (
          <Image
            key={item.id}
            src={item.imageUrl}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-ink-800 via-ink-900 to-black" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/75 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" />
      </div>

      <div className="absolute inset-0">
        <div className="mx-auto flex h-full max-w-[1600px] flex-col justify-end px-4 pb-14 md:px-8 md:pb-20">
          <div key={item.id} className="max-w-2xl animate-fade-in-up">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {item.access && (
                <Badge tone={item.access === "premium" ? "premium" : "free"}>
                  {item.access === "premium" ? "Premium" : "Grátis"}
                </Badge>
              )}
              {item.meta.map((meta) => (
                <span
                  key={meta}
                  className="rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-xs font-medium text-mist-300 backdrop-blur"
                >
                  {meta}
                </span>
              ))}
            </div>

            <h1 className="text-4xl font-black leading-[1.05] tracking-tight text-white md:text-6xl">
              {item.title}
            </h1>

            {item.description && (
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-mist-300 md:text-base">
                {item.description}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={item.href}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-500 px-7 text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgba(225,29,46,0.8)] transition hover:bg-brand-600"
              >
                <Play size={17} fill="currentColor" aria-hidden="true" />
                {item.watchLabel}
              </Link>
              <Link
                href={item.href}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-black/30 px-6 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/10"
              >
                <Info size={17} aria-hidden="true" />
                {item.infoLabel}
              </Link>
            </div>
          </div>

          {items.length > 1 && (
            <div className="mt-8 flex items-center gap-2" role="tablist" aria-label="Destaques">
              {items.map((dot, i) => (
                <button
                  key={dot.id}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Destaque ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    i === index ? "w-8 bg-brand-500" : "w-4 bg-white/30 hover:bg-white/60",
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
