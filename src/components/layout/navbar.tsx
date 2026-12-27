"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Clapperboard,
  Clock,
  Crown,
  Heart,
  Home,
  Library,
  LogOut,
  Menu,
  Search,
  Shield,
  Tv,
  Upload,
  User,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { locales, type Locale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const LOCALE_NAMES: Record<Locale, string> = {
  pt: "Português",
  en: "English",
  es: "Español",
  fr: "Français",
};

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
  const [langOpen, setLangOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 12);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setMenuOpen(false);
    setBellOpen(false);
    setLangOpen(false);
  }

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setLangOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setBellOpen(false);
        setLangOpen(false);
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
    { href: "/filmes", label: dict.nav.movies, icon: Clapperboard },
    { href: "/series", label: dict.nav.series, icon: Tv },
    { href: "/livros", label: dict.nav.books, icon: Library },
    { href: "/premium", label: dict.nav.premium, icon: Crown },
    { href: "/submeter", label: dict.nav.submit, icon: Upload },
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
    <header
      className={cn(
        "sticky top-0 z-50 transition-all duration-300",
        scrolled || mobileOpen
          ? "border-b border-white/5 bg-black/95 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
          : "border-b border-transparent bg-gradient-to-b from-black/80 via-black/40 to-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-4 md:h-[72px] md:gap-6 md:px-8">
        <Link
          href={localePath(locale, "/")}
          aria-label="Cinebooktunnel"
          className="shrink-0"
        >
          <Logo priority />
        </Link>

        <nav
          aria-label={dict.nav.mainNav}
          className="hidden items-center gap-1 lg:flex"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={localePath(locale, link.href)}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors duration-200",
                isActive(link.href)
                  ? "text-white"
                  : "text-mist-300 hover:text-white",
              )}
            >
              {link.icon && <link.icon size={16} aria-hidden="true" />}
              {link.label}
              {isActive(link.href) && (
                <span
                  className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-brand-500"
                  aria-hidden="true"
                />
              )}
            </Link>
          ))}
        </nav>

        <form
          onSubmit={onSearch}
          role="search"
          className="ml-auto hidden max-w-xs flex-1 md:flex"
        >
          <div className="relative w-full">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.nav.search}
              aria-label={dict.nav.searchLabel}
              className="h-10 w-full rounded-full border border-white/10 bg-black/60 py-2 pl-4 pr-11 text-sm text-white placeholder:text-mist-500 transition-colors focus:border-white/40 focus:bg-black/80 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            <Search
              size={16}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-mist-500"
              aria-hidden="true"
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

          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              aria-label={dict.nav.language}
              aria-expanded={langOpen}
              aria-haspopup="menu"
              className="flex h-10 items-center gap-1 rounded-full border border-white/10 px-3 text-xs font-bold uppercase text-mist-300 hover:border-white/30 hover:text-white"
            >
              {locale}
              <ChevronDown
                size={14}
                aria-hidden="true"
                className={cn(
                  "text-mist-400 transition-transform duration-200",
                  langOpen && "rotate-180",
                )}
              />
            </button>
            {langOpen && (
              <div
                role="menu"
                aria-label={dict.nav.language}
                className="absolute right-0 top-12 w-40 overflow-hidden rounded-xl border border-white/10 bg-ink-800 shadow-2xl"
              >
                {locales.map((code) => (
                  <button
                    key={code}
                    type="button"
                    role="menuitem"
                    aria-current={code === locale ? "true" : undefined}
                    onClick={() => {
                      setLangOpen(false);
                      if (code === locale) return;
                      const rest =
                        pathname.replace(new RegExp(`^/${locale}`), "") || "/";
                      document.cookie = `locale=${code}; path=/; max-age=31536000`;
                      router.push(`/${code}${rest === "/" ? "" : rest}`);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors",
                      code === locale
                        ? "bg-white/10 font-semibold text-white"
                        : "text-mist-300 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    {LOCALE_NAMES[code]}
                    <span className="text-[11px] font-bold uppercase text-mist-500">
                      {code}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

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
                    {dict.nav.noNotifications}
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
                <span className="hidden flex-col items-start leading-tight lg:flex">
                  <span className="max-w-[120px] truncate text-sm font-semibold text-white">
                    {user.name}
                  </span>
                  <span className="max-w-[120px] truncate text-[11px] text-mist-400">
                    {user.email}
                  </span>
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
          <nav aria-label={dict.nav.mainNavMobile} className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={localePath(locale, link.href)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors",
                isActive(link.href)
                  ? "bg-white/10 text-white"
                  : "text-mist-300 hover:bg-white/5 hover:text-white",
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
