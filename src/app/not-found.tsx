import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { locale } from "next/root-params";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { EmptyState } from "@/components/ui/state";

async function resolveLocale(): Promise<Locale> {
  try {
    const raw = await locale();
    return isLocale(raw) ? raw : defaultLocale;
  } catch {
    return defaultLocale;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await resolveLocale());
  return { title: dict.errors.notFound };
}

export default async function NotFound() {
  const loc = await resolveLocale();
  const dict = await getDictionary(loc);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
      <EmptyState
        icon={<SearchX size={26} aria-hidden="true" />}
        title={dict.errors.notFound}
        description={dict.errors.notFoundDescription}
        action={
          <Link
            href={localePath(loc, "/")}
            className="inline-flex h-9 items-center justify-center rounded-full bg-brand-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
          >
            {dict.nav.home}
          </Link>
        }
      />
    </div>
  );
}
