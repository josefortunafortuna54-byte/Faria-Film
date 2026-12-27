"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, Clapperboard, CircleHelp, User } from "lucide-react";
import { Logo } from "@/components/logo";
import { localePath, useDict, useLocale } from "@/i18n/LocaleProvider";

function YouTubeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="size-5"
    >
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-5.8ZM9.5 15.6V8.4L15.8 12l-6.3 3.6Z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
      className="size-5"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.5" cy="6.5" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="size-5"
    >
      <path d="M13.5 21.5v-8.2h2.75l.41-3.19H13.5V7.97c0-.92.26-1.55 1.58-1.55h1.69V3.57c-.29-.04-1.3-.13-2.47-.13-2.44 0-4.11 1.49-4.11 4.23v2.37H7.42v3.19h2.77v8.2h3.31Z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="size-5"
    >
      <path d="M18.9 2.25h3.3l-7.23 8.26L23.55 21.75h-6.67l-5.23-6.84-5.98 6.84H2.36l7.73-8.83L1.95 2.25h6.84l4.73 6.26 5.38-6.26Zm-1.16 17.64h1.83L7.91 4.11H5.94l11.8 15.78Z" />
    </svg>
  );
}

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      aria-label={label}
      className="flex size-11 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-gold-400 hover:text-gold-400"
    >
      {children}
    </a>
  );
}

function highlightCompany(text: string) {
  const [before, after] = text.split("Angola Mbanza Filmes");
  return (
    <>
      {before}
      <span className="font-semibold text-gold-400">Angola Mbanza Filmes</span>
      {after}
    </>
  );
}

export function Footer() {
  const dict = useDict();
  const locale = useLocale();

  const columns = [
    {
      title: dict.footer.about,
      Icon: Clapperboard,
      links: [
        { label: dict.nav.movies, href: "/filmes" },
        { label: dict.nav.series, href: "/series" },
        { label: dict.nav.books, href: "/livros" },
      ],
    },
    {
      title: dict.nav.account,
      Icon: User,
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
      Icon: CircleHelp,
      links: [
        { label: dict.footer.terms, href: "/termos" },
        { label: dict.footer.privacy, href: "/privacidade" },
        { label: dict.footer.contact, href: "/contacto" },
      ],
    },
  ];

  return (
    <footer
      className="relative mt-16 bg-ink-950 bg-cover bg-bottom bg-no-repeat"
      style={{
        backgroundImage:
          "linear-gradient(rgba(0,0,0,0.8), rgba(0,0,0,0.8)), url('/rodape.jpg')",
      }}
    >
      <div className="mx-auto max-w-[1600px] px-4 pt-12 md:px-8 md:pt-16">
        <div className="grid gap-10 md:grid-cols-[1.7fr_1fr_1fr_1.1fr] md:gap-0">
          <div className="flex flex-col gap-4 md:pr-10">
            <Logo className="w-[200px] md:w-[260px]" />
            <p className="text-lg font-semibold text-white md:text-xl">
              {dict.footer.tagline}
            </p>
            <p className="text-sm text-mist-300 md:text-base">
              {highlightCompany(dict.footer.company)}
            </p>
            <div className="mt-2 flex gap-3">
              <SocialLink href="#" label="YouTube">
                <YouTubeIcon />
              </SocialLink>
              <SocialLink href="#" label="Instagram">
                <InstagramIcon />
              </SocialLink>
              <SocialLink href="#" label="Facebook">
                <FacebookIcon />
              </SocialLink>
              <SocialLink href="#" label="X">
                <XIcon />
              </SocialLink>
            </div>
          </div>
          {columns.map(({ title, Icon, links }) => (
            <nav
              key={title}
              aria-label={title}
              className="md:border-l md:border-white/15 md:px-8"
            >
              <Icon className="size-7 text-gold-400" aria-hidden="true" />
              <p className="mt-3 w-fit border-b-2 border-gold-400 pb-2 text-lg font-bold uppercase tracking-wide text-white md:text-xl">
                {title}
              </p>
              <ul className="mt-6 flex flex-col gap-3.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={localePath(locale, link.href)}
                      className="flex items-center justify-between gap-4 text-[15px] text-white transition-colors hover:text-gold-400"
                    >
                      {link.label}
                      <ChevronRight
                        className="size-4 shrink-0 text-gold-400"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex h-16 items-center justify-center text-center text-sm text-white md:h-[4.5rem] md:text-base">
          <p>
            © {new Date().getFullYear()}{" "}
            <span className="font-semibold text-gold-400">Angola Mbanza Filmes</span>.{" "}
            {dict.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
