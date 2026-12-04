"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent } from "react";
import { Search } from "lucide-react";
import { useDict } from "@/i18n/LocaleProvider";

export function SearchBar({ placeholder }: { placeholder?: string }) {
  const dict = useDict();
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = searchParams.get("q") ?? "";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const value = String(formData.get("q") ?? "").trim();
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("q", value);
    else params.delete("q");
    const query = params.toString();
    router.replace(query ? `?${query}` : "?", { scroll: false });
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-md items-center gap-2">
      <div className="relative flex-1">
        <Search
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500"
        />
        <input
          type="search"
          name="q"
          key={current}
          defaultValue={current}
          placeholder={placeholder ?? dict.admin.searchPlaceholder}
          aria-label={placeholder ?? dict.admin.searchPlaceholder}
          className="h-11 w-full rounded-xl border border-white/10 bg-ink-800 pl-10 pr-4 text-sm text-white placeholder:text-mist-500 transition-colors focus:border-brand-500 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="h-11 rounded-xl border border-white/15 bg-ink-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-ink-600"
      >
        {dict.common.search}
      </button>
    </form>
  );
}
