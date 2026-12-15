import type { MovieKind } from "@/types/database";

export function formatKz(amount: number): string {
  return new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatMoney(amount: number, currency: "AOA" | "USD"): string {
  return currency === "AOA" ? formatKz(amount) : formatUsd(amount);
}

export function formatMinutes(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return "";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

export function formatProgress(value: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return `${clamped}%`;
}

const DATE_LOCALES: Record<string, string> = {
  pt: "pt-AO",
  en: "en-GB",
  es: "es-ES",
  fr: "fr-FR",
};

export function formatDate(iso: string, locale: string = "pt"): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[locale] ?? DATE_LOCALES.pt, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function daysUntil(iso: string): number {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

const MOVIE_KINDS = ["film", "documentary", "short"] as const;

/** Lê o parâmetro `tipo` da URL e devolve um MovieKind válido, se for o caso. */
export function parseMovieKind(
  value: string | string[] | undefined,
): MovieKind | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return MOVIE_KINDS.find((kind) => kind === raw);
}

/** Lê o parâmetro `page` da URL e devolve um inteiro válido (1..max). */
export function parsePage(
  value: string | string[] | undefined,
  max = 100,
): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number.parseInt(raw ?? "", 10);
  if (Number.isNaN(parsed) || parsed < 1) return 1;
  return Math.min(parsed, max);
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

/**
 * Escapa caracteres estruturais do PostgREST usados em `.or(...)` / `ilike`,
 * para que a pesquisa do utilizador não quebre ou altere o filtro.
 */
export function escapeLikeValue(value: string): string {
  return value
    .replace(/[\\%_]/g, (ch) => `\\${ch}`)
    .replace(/[(),]/g, " ")
    .trim()
    .slice(0, 120);
}

export function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
    /(?:youtube\.com\/embed\/)([\w-]{11})/,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  if (/^[\w-]{11}$/.test(url)) return url;
  return null;
}
