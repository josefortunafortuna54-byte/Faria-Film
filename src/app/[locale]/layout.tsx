import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Anton, Inter } from "next/font/google";
import { Toaster } from "sonner";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, locales } from "@/i18n/config";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { Navbar, type NavbarUser } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { createClient } from "@/lib/supabase/server";
import { siteBaseUrl } from "@/lib/site";
import { OG_IMAGE, SITE_NAME, ogLocale } from "@/lib/seo";
import "../globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const anton = Anton({
  weight: "400",
  variable: "--font-anton",
  subsets: ["latin"],
  display: "swap",
});

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return {
    metadataBase: new URL(siteBaseUrl()),
    title: {
      default: dict.meta.title,
      template: `%s · Cinebooktunnel`,
    },
    description: dict.meta.description,
    verification: {
      google: "Z4ctJbxy-Ux4Z5GMB6XXWLLrv4uqP306myEycvzJNiA",
    },
    icons: {
      icon: "/logo.png",
      apple: "/logo.png",
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: ogLocale(locale),
      images: [{ ...OG_IMAGE }],
    },
    twitter: {
      card: "summary_large_image",
      images: [OG_IMAGE.url],
    },
  };
}

async function getNavbarUser(): Promise<NavbarUser | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name, role")
      .eq("id", user.id)
      .single();

    return {
      name:
        profile?.display_name ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "User",
      email: user.email ?? "",
      role: profile?.role === "admin" ? "admin" : "user",
    };
  } catch {
    return null;
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const user = await getNavbarUser();

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${anton.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col bg-ink-950 text-mist-100">
        <LocaleProvider locale={locale} dict={dict}>
          <Navbar user={user} />
          <main className="flex-1">{children}</main>
          <Footer />
        </LocaleProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#0e1526",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#f8fafc",
            },
          }}
        />
      </body>
    </html>
  );
}
