"use client";

import {
  BookOpen,
  CreditCard,
  Film,
  Inbox,
  Layers,
  LayoutDashboard,
  PenLine,
  Receipt,
  Tags,
  Tv,
  Users,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";

type NavKey =
  | "dashboard"
  | "movies"
  | "series"
  | "books"
  | "authors"
  | "genres"
  | "submissions"
  | "users"
  | "payments"
  | "subscriptions"
  | "plans";

type NavItem = {
  key: NavKey;
  path: string;
  Icon: typeof Film;
};

const items: NavItem[] = [
  { key: "dashboard", path: "/admin", Icon: LayoutDashboard },
  { key: "movies", path: "/admin/filmes", Icon: Film },
  { key: "series", path: "/admin/series", Icon: Tv },
  { key: "books", path: "/admin/livros", Icon: BookOpen },
  { key: "authors", path: "/admin/autores", Icon: PenLine },
  { key: "genres", path: "/admin/generos", Icon: Tags },
  { key: "submissions", path: "/admin/submissoes", Icon: Inbox },
  { key: "users", path: "/admin/utilizadores", Icon: Users },
  { key: "payments", path: "/admin/pagamentos", Icon: Receipt },
  { key: "subscriptions", path: "/admin/subscricoes", Icon: CreditCard },
  { key: "plans", path: "/admin/planos", Icon: Layers },
];

export function AdminSidebar() {
  const dict = useDict();
  const locale = useLocale();
  const pathname = usePathname();

  function hrefFor(path: string) {
    return localePath(locale, path);
  }

  function isActive(path: string) {
    const href = hrefFor(path);
    if (path === "/admin") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      <aside className="sticky top-20 hidden h-fit w-56 shrink-0 md:block">
        <div className="rounded-2xl border border-white/10 bg-ink-900/60 p-3">
          <p className="flex items-center gap-2 px-3 pb-3 pt-1 text-xs font-bold uppercase tracking-widest text-mist-500">
            <ShieldCheck size={14} aria-hidden="true" />
            {dict.admin.title}
          </p>
          <nav aria-label={dict.admin.title} className="flex flex-col gap-1">
            {items.map(({ key, path, Icon }) => {
              const active = isActive(path);
              return (
                <Link
                  key={path}
                  href={hrefFor(path)}
                  aria-current={active ? "page" : undefined}
                  className={
                    active
                      ? "flex items-center gap-3 rounded-xl bg-brand-500 px-3 py-2.5 text-sm font-semibold text-white"
                      : "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-mist-300 transition-colors hover:bg-white/5 hover:text-white"
                  }
                >
                  <Icon size={17} aria-hidden="true" />
                  {dict.admin[key]}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      <nav
        aria-label={dict.admin.title}
        className="no-scrollbar -mx-4 mb-2 flex gap-2 overflow-x-auto px-4 md:hidden"
      >
        {items.map(({ key, path, Icon }) => {
          const active = isActive(path);
          return (
            <Link
              key={path}
              href={hrefFor(path)}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "inline-flex shrink-0 items-center gap-2 rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white"
                  : "inline-flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-ink-900/60 px-4 py-2 text-sm font-medium text-mist-300"
              }
            >
              <Icon size={15} aria-hidden="true" />
              {dict.admin[key]}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
