"use client";

import { useRef, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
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
      <h2 className="flex items-center gap-3 text-lg font-bold text-white md:text-xl">
        <span className="h-5 w-1 rounded-full bg-brand-500" aria-hidden="true" />
        {title}
      </h2>
      {href && linkLabel && (
        <Link
          href={href}
          className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-400 transition-colors hover:text-brand-500"
        >
          {linkLabel}
          <ChevronRight size={15} aria-hidden="true" />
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
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 md:gap-4"
      >
        {children}
      </div>
      <button
        type="button"
        aria-label={`Scroll ${label} left`}
        onClick={() => scroll(-1)}
        className="absolute -left-3 top-[38%] hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-ink-900/90 text-white opacity-0 shadow-xl transition group-hover/row:opacity-100 focus-visible:opacity-100 md:flex"
      >
        <ArrowLeft size={18} />
      </button>
      <button
        type="button"
        aria-label={`Scroll ${label} right`}
        onClick={() => scroll(1)}
        className="absolute -right-3 top-[38%] hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-ink-900/90 text-white opacity-0 shadow-xl transition group-hover/row:opacity-100 focus-visible:opacity-100 md:flex"
      >
        <ArrowRight size={18} />
      </button>
    </div>
  );
}

export function CardSlot({ children }: { children: ReactNode }) {
  return (
    <div
      role="listitem"
      className="w-[45vw] shrink-0 snap-start sm:w-[30vw] md:w-[22vw] lg:w-[16.5vw] xl:w-[14vw]"
    >
      {children}
    </div>
  );
}
