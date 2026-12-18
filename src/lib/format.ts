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

/** Fonte para o preview no hover do card: trailer oficial e, na falta dele, o vídeo do título. */
export function previewSource(item: {
  trailer_url?: string | null;
  youtube_url?: string | null;
}): string | null {
  return item.trailer_url ?? item.youtube_url ?? null;
}

export function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();
  if (trimmed === "") return null;
  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;

  const isId = (value: string | null): value is string =>
    Boolean(value && /^[\w-]{11}$/.test(value));

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return isId(id ?? null) ? id : null;
    }
    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const queryId = parsed.searchParams.get("v");
      if (isId(queryId)) return queryId;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const first = parts[0];
      if (
        (first === "embed" || first === "shorts" || first === "live" || first === "v") &&
        isId(parts[1] ?? null)
      ) {
        return parts[1];
      }
    }
  } catch {
    // URL inválida — cai para os padrões regulares abaixo.
  }

  const patterns = [
    /(?:youtube\.com\/watch\?(?:[^#]*&)?v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
    /(?:youtube\.com\/embed\/)([\w-]{11})/,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match) return match[1];
  }
  return null;
}
