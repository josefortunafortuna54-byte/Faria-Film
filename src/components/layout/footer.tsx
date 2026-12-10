"use client";

import Link from "next/link";
import { Logo } from "@/components/logo";
import { localePath, useDict, useLocale } from "@/i18n/LocaleProvider";

export function Footer() {
  const dict = useDict();
  const locale = useLocale();

  const columns = [
    {
      title: dict.footer.about,
      links: [
        { label: dict.nav.movies, href: "/filmes" },
        { label: dict.nav.series, href: "/series" },
        { label: dict.nav.books, href: "/livros" },
      ],
    },
    {
      title: dict.nav.account,
      links: [
        { label: dict.nav.profile, href: "/perfil" },
        { label: dict.nav.favorites, href: "/favoritos" },
        { label: dict.nav.history, href: "/historico" },
        { label: dict.premium.title, href: "/premium" },
        { label: dict.submit.footerLink, href: "/submeter" },
      ],
    },
    {
      title: dict.footer.help,
      links: [
        { label: dict.footer.terms, href: "/termos" },
        { label: dict.footer.privacy, href: "/privacidade" },
        { label: dict.footer.contact, href: "/contacto" },
      ],
    },
  ];

  return (
    <footer className="mt-16 border-t border-white/5 bg-ink-950">
      <div className="mx-auto max-w-[1600px] px-4 py-12 md:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-3">
            <Logo />
            <p className="max-w-xs text-sm text-mist-400">{dict.footer.tagline}</p>
            <p className="text-xs text-mist-500">{dict.footer.company}</p>
          </div>
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">
                {column.title}
              </p>
              <ul className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={localePath(locale, link.href)}
                      className="text-sm text-mist-400 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-10 border-t border-white/5 pt-6 text-center text-xs text-mist-500">
          © {new Date().getFullYear()} Luar Company. {dict.footer.rights}
        </div>
      </div>
    </footer>
  );
}
