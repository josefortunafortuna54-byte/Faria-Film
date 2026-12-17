import type { Access, Currency, MovieKind, PublishStatus } from "@/types/database";

export type ActionCode =
  | "unauthorized"
  | "forbidden"
  | "notFound"
  | "validation"
  | "conflict"
  | "db";

export type ActionResult = {
  ok: boolean;
  code?: ActionCode;
  error?: string;
  id?: string;
};

export function ok(id?: string): ActionResult {
  return { ok: true, id };
}

export function fail(code: ActionCode, error?: string): ActionResult {
  return { ok: false, code, error };
}

export type MoviePayload = {
  id?: string;
  title: string;
  slug: string;
  kind?: MovieKind;
  synopsis: string | null;
  release_year: number | null;
  duration_minutes: number | null;
  age_rating: string | null;
  youtube_url: string | null;
  trailer_url: string | null;
  video_path: string | null;
  rating: number;
  access: Access;
  status: PublishStatus;
  is_featured: boolean;
  poster_path: string | null;
  backdrop_path: string | null;
  genre_ids: string[];
};

export type SeriesPayload = {
  id?: string;
  title: string;
  slug: string;
  synopsis: string | null;
  release_year: number | null;
  age_rating: string | null;
  trailer_url: string | null;
  rating: number;
  access: Access;
  status: PublishStatus;
  is_featured: boolean;
  poster_path: string | null;
  backdrop_path: string | null;
  genre_ids: string[];
};

export type SeasonPayload = {
  id?: string;
  series_id: string;
  number: number;
  title: string | null;
};

export type EpisodePayload = {
  id?: string;
  season_id: string;
  number: number;
  title: string;
  synopsis: string | null;
  duration_minutes: number | null;
  poster_path: string | null;
  youtube_url: string | null;
  video_path: string | null;
  access: Access;
  status: PublishStatus;
};

export type BookPayload = {
  id?: string;
  title: string;
  slug: string;
  synopsis: string | null;
  author_id: string | null;
  cover_path: string | null;
  file_path: string | null;
  format: "pdf" | "epub";
  pages: number | null;
  language: string | null;
  publisher: string | null;
  published_at: string | null;
  rating: number;
  access: Access;
  status: PublishStatus;
  is_featured: boolean;
  genre_ids: string[];
};

export type AuthorPayload = {
  id?: string;
  name: string;
  slug: string;
  bio: string | null;
  photo_path: string | null;
};

export type GenrePayload = {
  id?: string;
  name: string;
  slug: string;
};

export type PlanPayload = {
  id?: string;
  name: string;
  description: string | null;
  price: number;
  currency: Currency;
  duration_days: number;
  features: string[];
  is_active: boolean;
  is_most_popular: boolean;
  sort_order: number;
};
