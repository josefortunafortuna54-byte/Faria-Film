import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { siteBaseUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const base = siteBaseUrl();
  const disallow = [
    "/api",
    ...locales.flatMap((locale) => [
      `/${locale}/admin`,
      `/${locale}/perfil`,
      `/${locale}/historico`,
      `/${locale}/favoritos`,
      `/${locale}/entrar`,
      `/${locale}/registar`,
      `/${locale}/premium/checkout`,
    ]),
  ];

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow,
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
