"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { useLocale } from "@/i18n/LocaleProvider";

export function MoonMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={cn("h-9 w-9", className)}
    >
      <path
        d="M31 6c-1.7 5.4-6.7 9.3-12.7 9.3-7.3 0-13.2 5.9-13.2 13.2S11 41.7 18.3 41.7c6.3 0 11.6-4.4 12.9-10.2-2.9 2.2-6.6 3.5-10.6 3.5-9.2 0-16.6-7.5-16.6-16.7S11.4 11.6 20.6 11.6c4.1 0 7.9 1.5 10.9 3.9-.1-1.3-.2-2.6-.5-3.9-.5.6-1.2 1.1-2 1.4z"
        fill="url(#moon-gradient)"
      />
      <path
        d="M37 4l1.1 3.3L41.5 8.5l-3.4 1.2L37 13l-1.2-3.3L32.5 8.5l3.3-1.2L37 4z"
        fill="#fff"
      />
      <path
        d="M41 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z"
        fill="#fff"
        opacity=".85"
      />
      <path
        d="M28 25l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6z"
        fill="#fff"
        opacity=".7"
      />
      <defs>
        <linearGradient id="moon-gradient" x1="6" y1="6" x2="40" y2="42">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#9db4d8" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Logo({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  const locale = useLocale();
  const isForeign = locale !== "pt";

  return (
    <Image
      src={
        isForeign
          ? "/American%20Movie%20Classics(LSA%20).png"
          : "/logo.png"
      }
      alt={isForeign ? "American Movie Classics" : "Cinebooktunnel"}
      width={isForeign ? 2172 : 1766}
      height={isForeign ? 724 : 418}
      priority={priority}
      sizes="(min-width: 768px) 168px, 148px"
      className={cn(
        "h-auto w-[148px] object-contain md:w-[168px]",
        isForeign && "w-[130px] md:w-[150px]",
        className,
      )}
    />
  );
}
