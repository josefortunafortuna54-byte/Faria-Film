import "server-only";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./config";

const dictionaries = {
  pt: () => import("@/messages/pt.json").then((m) => m.default),
  en: () => import("@/messages/en.json").then((m) => m.default),
  es: () => import("@/messages/es.json").then((m) => m.default),
  fr: () => import("@/messages/fr.json").then((m) => m.default),
};

export type Dictionary = Awaited<ReturnType<(typeof dictionaries)["pt"]>>;

export async function getDictionary(locale?: string): Promise<Dictionary> {
  if (!locale || !isLocale(locale)) notFound();
  return dictionaries[locale as Locale]();
}
