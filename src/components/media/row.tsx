"use client";

import { useRef, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function SectionHeader({
  title,
  href,
  linkLabel,
  className,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4", className)}>
      <h2 className="text-lg font-bold tracking-tight text-white md:text-2xl">
        {title}
      </h2>
      {href && linkLabel && (
        <Link
          href={href}
          className="group flex shrink-0 items-center gap-1 text-sm font-semibold text-mist-400 transition-colors hover:text-white"
        >
          {linkLabel}
          <ChevronRight
            size={15}
            className="transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}

export function Row({
  children,
  label,
  className,
}: {
  children: ReactNode;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function scroll(direction: 1 | -1) {
    const node = ref.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <div className={cn("group/row relative", className)}>
      <div
        ref={ref}
        role="list"
        aria-label={label}
        className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth pb-2 pt-1 md:gap-3"
      >
        {children}
      </div>
      <button
        type="button"
        aria-label={`${label} ←`}
        onClick={() => scroll(-1)}
        className="absolute inset-y-0 left-0 z-10 hidden w-12 items-center justify-center rounded-l-lg bg-gradient-to-r from-black/90 to-transparent text-white opacity-0 transition-opacity duration-200 group-hover/row:opacity-100 focus-visible:opacity-100 md:flex"
      >
        <ChevronLeft size={36} strokeWidth={1.5} />
      </button>
      <button
        type="button"
        aria-label={`${label} →`}
        onClick={() => scroll(1)}
        className="absolute inset-y-0 right-0 z-10 hidden w-12 items-center justify-center rounded-r-lg bg-gradient-to-l from-black/90 to-transparent text-white opacity-0 transition-opacity duration-200 group-hover/row:opacity-100 focus-visible:opacity-100 md:flex"
      >
        <ChevronRight size={36} strokeWidth={1.5} />
      </button>
    </div>
  );
}

export function RowSection({
  title,
  label,
  kicker,
  href,
  linkLabel,
  children,
  className,
}: {
  title: string;
  label?: string;
  kicker?: string;
  href?: string;
  linkLabel?: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const ariaLabel = label ?? title;

  function scroll(direction: 1 | -1) {
    const node = ref.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <section className={className} aria-label={ariaLabel}>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          {kicker && (
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-400">
              {kicker}
            </p>
          )}
          <h2 className="font-display text-xl leading-tight tracking-tight text-white md:text-2xl">
            {title}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {href && linkLabel && (
            <Link
              href={href}
              className="group flex items-center gap-1 pr-1 text-sm font-semibold text-mist-400 transition-colors hover:text-white"
            >
              {linkLabel}
              <ChevronRight
                size={15}
                className="transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          )}
          <button
            type="button"
            aria-label={`${ariaLabel} ←`}
            onClick={() => scroll(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-mist-300 transition-colors hover:border-white/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`${ariaLabel} →`}
            onClick={() => scroll(1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-mist-300 transition-colors hover:border-white/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div
        ref={ref}
        role="list"
        aria-label={ariaLabel}
        className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth pb-2 pt-1 md:gap-3"
      >
        {children}
      </div>
    </section>
  );
}

export function CardSlot({
  children,
  size = "default",
}: {
  children: ReactNode;
  size?: "default" | "wide";
}) {
  return (
    <div
      role="listitem"
      className={cn(
        "shrink-0 snap-start",
        size === "wide"
          ? "w-[78vw] sm:w-[46vw] md:w-[32vw] lg:w-[24vw] xl:w-[19vw]"
          : "w-[42vw] sm:w-[28vw] md:w-[21vw] lg:w-[16vw] xl:w-[13.5vw]",
      )}
    >
      {children}
    </div>
  );
}
