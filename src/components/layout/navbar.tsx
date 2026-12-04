"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Clock,
  Crown,
  Heart,
  Home,
  LogOut,
  Menu,
  Search,
  Shield,
  User,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type NavbarUser = {
  name: string;
  email: string;
  role: "admin" | "user";
};

export function Navbar({ user }: { user: NavbarUser | null }) {
  const dict = useDict();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [query, setQuery] = useState("");

  const menuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setMenuOpen(false);
    setBellOpen(false);
  }

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setBellOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const links = [
    { href: "/", label: dict.nav.home, icon: Home },
    { href: "/filmes", label: dict.nav.movies, icon: null },
    { href: "/series", label: dict.nav.series, icon: null },
    { href: "/livros", label: dict.nav.books, icon: null },
    { href: "/premium", label: dict.nav.premium, icon: Crown },
  ];

  function isActive(href: string) {
    const full = localePath(locale, href);
    if (href === "/") return pathname === full;
    return pathname === full || pathname.startsWith(`${full}/`);
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    router.push(localePath(locale, `/pesquisa${q ? `?q=${encodeURIComponent(q)}` : ""}`));
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = localePath(locale, "/");
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-ink-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-4 md:h-[72px] md:gap-6 md:px-8">
        <Link
          href={localePath(locale, "/")}
          aria-label="Faria Film"
          className="shrink-0"
        >
          <Logo />
        </Link>

        <nav
          aria-label="Principal"
          className="hidden items-center gap-1 lg:flex"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={localePath(locale, link.href)}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                isActive(link.href)
                  ? "bg-brand-500 text-white"
                  : "text-mist-300 hover:bg-white/10 hover:text-white",
              )}
            >
              {link.icon && <link.icon size={16} aria-hidden="true" />}
              {link.label}
            </Link>
          ))}
        </nav>

        <form
          onSubmit={onSearch}
          role="search"
          className="ml-auto hidden max-w-xs flex-1 md:flex"
        >
          <div className="relative w-full">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.nav.search}
              aria-label={dict.nav.searchLabel}
              className="h-10 w-full rounded-full border border-white/10 bg-ink-800/80 pl-10 pr-4 text-sm text-white placeholder:text-mist-500 focus:border-brand-500 focus:outline-none"
            />
          </div>
        </form>

        <div className="flex items-center gap-1.5 md:gap-2">
          <Link
            href={localePath(locale, "/pesquisa")}
            aria-label={dict.nav.searchLabel}
            className="flex h-10 w-10 items-center justify-center rounded-full text-mist-300 hover:bg-white/10 hover:text-white md:hidden"
          >
            <Search size={18} />
          </Link>

          <button
            type="button"
            onClick={() => {
              const next = locale === "pt" ? "en" : "pt";
              const rest = pathname.replace(new RegExp(`^/${locale}`), "") || "/";
              document.cookie = `locale=${next}; path=/; max-age=31536000`;
              router.push(`/${next}${rest === "/" ? "" : rest}`);
            }}
            aria-label={dict.nav.language}
            className="flex h-10 items-center gap-1 rounded-full border border-white/10 px-3 text-xs font-bold uppercase text-mist-300 hover:border-white/30 hover:text-white"
          >
            {locale}
          </button>

          {user && (
            <div className="relative hidden md:block" ref={bellRef}>
              <button
                type="button"
                aria-label={dict.nav.notifications}
                aria-expanded={bellOpen}
                onClick={() => setBellOpen((v) => !v)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-mist-300 hover:bg-white/10 hover:text-white"
              >
                <Bell size={18} />
              </button>
              {bellOpen && (
                <div className="absolute right-0 top-12 w-64 rounded-xl border border-white/10 bg-ink-800 p-4 shadow-2xl">
                  <p className="text-sm font-semibold text-white">
                    {dict.nav.notifications}
                  </p>
                  <p className="mt-2 text-sm text-mist-400">
                    {locale === "pt"
                      ? "Sem notificações de momento."
                      : "No notifications right now."}
                  </p>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-label={dict.nav.account}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
                className="flex h-10 items-center gap-2 rounded-full border border-white/10 pl-1.5 pr-2.5 hover:border-white/30"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <ChevronDown size={14} className="text-mist-400" aria-hidden="true" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-12 w-60 overflow-hidden rounded-xl border border-white/10 bg-ink-800 shadow-2xl">
                  <div className="border-b border-white/10 px-4 py-3">
                    <p className="truncate text-sm font-semibold text-white">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-mist-400">{user.email}</p>
                  </div>
                  <div className="p-1.5">
                    <MenuLink href="/perfil" icon={User} label={dict.nav.profile} />
                    <MenuLink href="/favoritos" icon={Heart} label={dict.nav.favorites} />
                    <MenuLink href="/historico" icon={Clock} label={dict.nav.history} />
                    {user.role === "admin" && (
                      <MenuLink href="/admin" icon={Shield} label={dict.nav.admin} />
                    )}
                    <button
                      type="button"
                      onClick={logout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-mist-300 hover:bg-white/10 hover:text-white"
                    >
                      <LogOut size={16} aria-hidden="true" />
                      {dict.nav.logout}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link href={localePath(locale, "/entrar")}>
              <Button size="sm" className="h-10 px-5">
                {dict.nav.login}
              </Button>
            </Link>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? dict.nav.closeMenu : dict.nav.menu}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-mist-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/5 bg-ink-950 px-4 py-4 lg:hidden">
          <form onSubmit={onSearch} role="search" className="mb-4">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={dict.nav.search}
                aria-label={dict.nav.searchLabel}
                className="h-11 w-full rounded-full border border-white/10 bg-ink-800 pl-10 pr-4 text-sm text-white placeholder:text-mist-500 focus:border-brand-500 focus:outline-none"
              />
            </div>
          </form>
          <nav aria-label="Principal (móvel)" className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={localePath(locale, link.href)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium",
                  isActive(link.href)
                    ? "bg-brand-500 text-white"
                    : "text-mist-300 hover:bg-white/10 hover:text-white",
                )}
              >
                {link.icon && <link.icon size={17} aria-hidden="true" />}
                {link.label}
              </Link>
            ))}
            {user && (
              <>
                <Link
                  href={localePath(locale, "/perfil")}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-mist-300 hover:bg-white/10 hover:text-white"
                >
                  {dict.nav.profile}
                </Link>
                <Link
                  href={localePath(locale, "/favoritos")}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-mist-300 hover:bg-white/10 hover:text-white"
                >
                  {dict.nav.favorites}
                </Link>
                <Link
                  href={localePath(locale, "/historico")}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-mist-300 hover:bg-white/10 hover:text-white"
                >
                  {dict.nav.history}
                </Link>
                {user.role === "admin" && (
                  <Link
                    href={localePath(locale, "/admin")}
                    className="rounded-xl px-4 py-3 text-sm font-medium text-mist-300 hover:bg-white/10 hover:text-white"
                  >
                    {dict.nav.admin}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-mist-300 hover:bg-white/10 hover:text-white"
                >
                  <LogOut size={17} aria-hidden="true" />
                  {dict.nav.logout}
                </button>
              </>
            )}
            {!user && (
              <div className="mt-2 flex gap-2 px-1">
                <Link href={localePath(locale, "/entrar")} className="flex-1">
                  <Button className="w-full">{dict.nav.login}</Button>
                </Link>
                <Link href={localePath(locale, "/registar")} className="flex-1">
                  <Button variant="outline" className="w-full">
                    {dict.nav.register}
                  </Button>
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function MenuLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof User;
  label: string;
}) {
  const locale = useLocale();
  return (
    <Link
      href={localePath(locale, href)}
      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-mist-300 hover:bg-white/10 hover:text-white"
    >
      <Icon size={16} aria-hidden="true" />
      {label}
    </Link>
  );
}
