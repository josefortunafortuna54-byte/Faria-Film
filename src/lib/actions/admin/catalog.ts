"use server";

import { z } from "zod";
import { slugify } from "@/lib/format";
import { dbError, requireAdmin } from "./guard";
import {
  emptyToNull,
  removeCovers,
  removeMediaFiles,
  syncGenres,
  trimPayload,
  uniqueSlug,
} from "./helpers";
import {
  fail,
  ok,
  type ActionResult,
  type AuthorPayload,
  type BookPayload,
  type EpisodePayload,
  type GenrePayload,
  type MoviePayload,
  type SeasonPayload,
  type SeriesPayload,
} from "./types";

const text = z.string().min(1);
const ratingSchema = z.number().min(0).max(10);
const accessSchema = z.enum(["free", "premium"]);
const statusSchema = z.enum(["published", "draft"]);
const genreIdsSchema = z.array(z.string().min(1)).max(100);

const movieSchema = z.object({
  id: z.string().min(1).optional(),
  title: text.max(300),
  slug: z.string().max(300),
  kind: z.enum(["film", "documentary", "short"]).default("film"),
  synopsis: z.string().max(20000).nullable(),
  release_year: z.number().int().min(1900).max(2100).nullable(),
  duration_minutes: z.number().int().min(1).max(10000).nullable(),
  age_rating: z.string().max(20).nullable(),
  youtube_url: z.string().max(500).nullable(),
  trailer_url: z.string().max(500).nullable(),
  video_path: z.string().max(500).nullable(),
  rating: ratingSchema,
  access: accessSchema,
  status: statusSchema,
  is_featured: z.boolean(),
  poster_path: z.string().max(500).nullable(),
  backdrop_path: z.string().max(500).nullable(),
  genre_ids: genreIdsSchema,
});

const seriesSchema = z.object({
  id: z.string().min(1).optional(),
  title: text.max(300),
  slug: z.string().max(300),
  synopsis: z.string().max(20000).nullable(),
  release_year: z.number().int().min(1900).max(2100).nullable(),
  age_rating: z.string().max(20).nullable(),
  trailer_url: z.string().max(500).nullable(),
  rating: ratingSchema,
  access: accessSchema,
  status: statusSchema,
  is_featured: z.boolean(),
  poster_path: z.string().max(500).nullable(),
  backdrop_path: z.string().max(500).nullable(),
  genre_ids: genreIdsSchema,
});

const seasonSchema = z.object({
  id: z.string().min(1).optional(),
  series_id: z.string().min(1),
  number: z.number().int().min(1).max(9999),
  title: z.string().max(300).nullable(),
});

const episodeSchema = z.object({
  id: z.string().min(1).optional(),
  season_id: z.string().min(1),
  number: z.number().int().min(1).max(9999),
  title: text.max(300),
  synopsis: z.string().max(20000).nullable(),
  duration_minutes: z.number().int().min(1).max(10000).nullable(),
  poster_path: z.string().max(500).nullable(),
  youtube_url: z.string().max(500).nullable(),
  video_path: z.string().max(500).nullable(),
  access: accessSchema,
  status: statusSchema,
});

const bookSchema = z.object({
  id: z.string().min(1).optional(),
  title: text.max(300),
  slug: z.string().max(300),
  synopsis: z.string().max(20000).nullable(),
  author_id: z.string().min(1).nullable(),
  cover_path: z.string().max(500).nullable(),
  file_path: z.string().max(500).nullable(),
  format: z.enum(["pdf", "epub"]),
  pages: z.number().int().min(1).max(100000).nullable(),
  language: z.string().max(20).nullable(),
  publisher: z.string().max(300).nullable(),
  published_at: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  rating: ratingSchema,
  access: accessSchema,
  status: statusSchema,
  is_featured: z.boolean(),
  genre_ids: genreIdsSchema,
});

const authorSchema = z.object({
  id: z.string().min(1).optional(),
  name: text.max(300),
  slug: z.string().max(300),
  bio: z.string().max(20000).nullable(),
  photo_path: z.string().max(500).nullable(),
});

const genreSchema = z.object({
  id: z.string().min(1).optional(),
  name: text.max(100),
  slug: z.string().max(150),
});

function firstIssue(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "invalid";
}

// ---------------------------------------------------------------------------
// Filmes
// ---------------------------------------------------------------------------

export async function saveMovie(input: MoviePayload): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const raw = emptyToNull(
    trimPayload(input),
    [
      "synopsis",
      "age_rating",
      "youtube_url",
      "trailer_url",
      "video_path",
      "poster_path",
      "backdrop_path",
    ],
  );
  const parsed = movieSchema.safeParse(raw);
  if (!parsed.success) return fail("validation", firstIssue(parsed.error));

  const data = parsed.data;
  const slug = await uniqueSlug(
    supabase,
    "movies",
    data.slug || slugify(data.title),
    data.id,
  );
  if (!slug) return fail("validation");

  const row = {
    title: data.title,
    slug,
    kind: data.kind,
    synopsis: data.synopsis,
    release_year: data.release_year,
    duration_minutes: data.duration_minutes,
    age_rating: data.age_rating,
    youtube_url: data.youtube_url,
    trailer_url: data.trailer_url,
    video_path: data.video_path,
    rating: data.rating,
    access: data.access,
    status: data.status,
    is_featured: data.is_featured,
    poster_path: data.poster_path,
    backdrop_path: data.backdrop_path,
  };

  let id = data.id;
  let previous: {
    poster_path: string | null;
    backdrop_path: string | null;
    video_path: string | null;
  } | null = null;

  if (id) {
    const { data: existing } = await supabase
      .from("movies")
      .select("poster_path, backdrop_path, video_path")
      .eq("id", id)
      .limit(1)
      .maybeSingle();
    previous = existing;

    const { data: updated, error } = await supabase
      .from("movies")
      .update(row)
      .eq("id", id)
      .select("id")
      .single();

    if (error) return dbError(error);
    id = updated?.id ?? id;
  } else {
    const { data: created, error } = await supabase
      .from("movies")
      .insert(row)
      .select("id")
      .single();
    if (error) return dbError(error);
    id = created?.id;
  }

  if (!id) return fail("db");

  const genres = await syncGenres(supabase, "movie_genres", "movie_id", id, data.genre_ids);
  if (genres.error) return fail("db", genres.error);

  if (previous) {
    await removeCovers(supabase, [
      previous.poster_path !== row.poster_path ? previous.poster_path : null,
      previous.backdrop_path !== row.backdrop_path ? previous.backdrop_path : null,
    ]);
    if (previous.video_path && previous.video_path !== row.video_path) {
      await removeMediaFiles(supabase, [previous.video_path]);
    }
  }

  return ok(id);
}

export async function deleteMovie(id: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const { data: existing } = await supabase
    .from("movies")
    .select("id, poster_path, backdrop_path, video_path")
    .eq("id", id)
    .limit(1)
    .maybeSingle();
  if (!existing) return fail("notFound");

  const { error } = await supabase.from("movies").delete().eq("id", id);
  if (error) return dbError(error);

  await removeCovers(supabase, [existing.poster_path, existing.backdrop_path]);
  await removeMediaFiles(supabase, [existing.video_path]);
  return ok(id);
}

// ---------------------------------------------------------------------------
// SÃ©ries
// ---------------------------------------------------------------------------

export async function saveSeries(input: SeriesPayload): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const raw = emptyToNull(trimPayload(input), [
    "synopsis",
    "age_rating",
    "trailer_url",
    "poster_path",
    "backdrop_path",
  ]);
  const parsed = seriesSchema.safeParse(raw);
  if (!parsed.success) return fail("validation", firstIssue(parsed.error));

  const data = parsed.data;
  const slug = await uniqueSlug(
    supabase,
    "series",
    data.slug || slugify(data.title),
    data.id,
  );
  if (!slug) return fail("validation");

  const row = {
    title: data.title,
    slug,
    synopsis: data.synopsis,
    release_year: data.release_year,
    age_rating: data.age_rating,
    trailer_url: data.trailer_url,
    rating: data.rating,
    access: data.access,
    status: data.status,
    is_featured: data.is_featured,
    poster_path: data.poster_path,
    backdrop_path: data.backdrop_path,
  };

  let id = data.id;
  let previous: { poster_path: string | null; backdrop_path: string | null } | null =
    null;

  if (id) {
    const { data: existing } = await supabase
      .from("series")
      .select("poster_path, backdrop_path")
      .eq("id", id)
      .limit(1)
      .maybeSingle();
    previous = existing;

    const { data: updated, error } = await supabase
      .from("series")
      .update(row)
      .eq("id", id)
      .select("id")
      .single();

    if (error) return dbError(error);
    id = updated?.id ?? id;
  } else {
    const { data: created, error } = await supabase
      .from("series")
      .insert(row)
      .select("id")
      .single();
    if (error) return dbError(error);
    id = created?.id;
  }

  if (!id) return fail("db");

  const genres = await syncGenres(
    supabase,
    "series_genres",
    "series_id",
    id,
    data.genre_ids,
  );
  if (genres.error) return fail("db", genres.error);

  if (previous) {
    await removeCovers(supabase, [
      previous.poster_path !== row.poster_path ? previous.poster_path : null,
      previous.backdrop_path !== row.backdrop_path ? previous.backdrop_path : null,
    ]);
  }

  return ok(id);
}

export async function deleteSeries(id: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const { data: existing } = await supabase
    .from("series")
    .select("id, poster_path, backdrop_path")
    .eq("id", id)
    .limit(1)
    .maybeSingle();
  if (!existing) return fail("notFound");

  const { error } = await supabase.from("series").delete().eq("id", id);
  if (error) return dbError(error);

  await removeCovers(supabase, [existing.poster_path, existing.backdrop_path]);
  return ok(id);
}

// ---------------------------------------------------------------------------
// Temporadas / episÃ³dios
// ---------------------------------------------------------------------------

export async function saveSeason(input: SeasonPayload): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const parsed = seasonSchema.safeParse(trimPayload(input));
  if (!parsed.success) return fail("validation", firstIssue(parsed.error));

  const data = parsed.data;
  const row = {
    series_id: data.series_id,
    number: data.number,
    title: data.title || null,
  };

  if (data.id) {
    const { error } = await supabase
      .from("seasons")
      .update(row)
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) return dbError(error);
    return ok(data.id);
  }

  const { data: created, error } = await supabase
    .from("seasons")
    .insert(row)
    .select("id")
    .single();
  if (error) return dbError(error);
  return ok(created?.id);
}

export async function deleteSeason(id: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const { data: existing } = await supabase
    .from("seasons")
    .select("id")
    .eq("id", id)
    .limit(1)
    .maybeSingle();
  if (!existing) return fail("notFound");

  const { error } = await supabase.from("seasons").delete().eq("id", id);
  if (error) return dbError(error);
  return ok(id);
}

export async function saveEpisode(input: EpisodePayload): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const raw = emptyToNull(trimPayload(input), [
    "synopsis",
    "poster_path",
    "youtube_url",
    "video_path",
  ]);
  const parsed = episodeSchema.safeParse(raw);
  if (!parsed.success) return fail("validation", firstIssue(parsed.error));

  const data = parsed.data;
  const row = {
    season_id: data.season_id,
    number: data.number,
    title: data.title,
    synopsis: data.synopsis,
    duration_minutes: data.duration_minutes,
    poster_path: data.poster_path,
    youtube_url: data.youtube_url,
    video_path: data.video_path,
    access: data.access,
    status: data.status,
  };

  if (data.id) {
    const { data: existing } = await supabase
      .from("episodes")
      .select("poster_path, video_path")
      .eq("id", data.id)
      .limit(1)
      .maybeSingle();

    const { error } = await supabase
      .from("episodes")
      .update(row)
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) return dbError(error);

    if (existing && existing.poster_path !== row.poster_path) {
      await removeCovers(supabase, [existing.poster_path]);
    }
    if (existing && existing.video_path && existing.video_path !== row.video_path) {
      await removeMediaFiles(supabase, [existing.video_path]);
    }
    return ok(data.id);
  }

  const { data: created, error } = await supabase
    .from("episodes")
    .insert(row)
    .select("id")
    .single();
  if (error) return dbError(error);
  return ok(created?.id);
}

export async function deleteEpisode(id: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const { data: existing } = await supabase
    .from("episodes")
    .select("id, poster_path, video_path")
    .eq("id", id)
    .limit(1)
    .maybeSingle();
  if (!existing) return fail("notFound");

  const { error } = await supabase.from("episodes").delete().eq("id", id);
  if (error) return dbError(error);

  await removeCovers(supabase, [existing.poster_path]);
  await removeMediaFiles(supabase, [existing.video_path]);
  return ok(id);
}

// ---------------------------------------------------------------------------
// Livros
// ---------------------------------------------------------------------------

export async function saveBook(input: BookPayload): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const raw = emptyToNull(trimPayload(input), [
    "synopsis",
    "author_id",
    "cover_path",
    "file_path",
    "language",
    "publisher",
    "published_at",
  ]);
  const parsed = bookSchema.safeParse(raw);
  if (!parsed.success) return fail("validation", firstIssue(parsed.error));

  const data = parsed.data;
  const slug = await uniqueSlug(
    supabase,
    "books",
    data.slug || slugify(data.title),
    data.id,
  );
  if (!slug) return fail("validation");

  const row = {
    title: data.title,
    slug,
    synopsis: data.synopsis,
    author_id: data.author_id,
    cover_path: data.cover_path,
    file_path: data.file_path,
    format: data.format,
    pages: data.pages,
    language: data.language,
    publisher: data.publisher,
    published_at: data.published_at,
    rating: data.rating,
    access: data.access,
    status: data.status,
    is_featured: data.is_featured,
  };

  let id = data.id;
  let previous: { cover_path: string | null; file_path: string | null } | null = null;

  if (id) {
    const { data: existing } = await supabase
      .from("books")
      .select("cover_path, file_path")
      .eq("id", id)
      .limit(1)
      .maybeSingle();
    previous = existing;

    const { data: updated, error } = await supabase
      .from("books")
      .update(row)
      .eq("id", id)
      .select("id")
      .single();
    if (error) return dbError(error);
    id = updated?.id ?? id;
  } else {
    const { data: created, error } = await supabase
      .from("books")
      .insert(row)
      .select("id")
      .single();
    if (error) return dbError(error);
    id = created?.id;
  }

  if (!id) return fail("db");

  const genres = await syncGenres(supabase, "book_genres", "book_id", id, data.genre_ids);
  if (genres.error) return fail("db", genres.error);

  if (previous) {
    if (previous.cover_path && previous.cover_path !== row.cover_path) {
      await removeCovers(supabase, [previous.cover_path]);
    }
    if (previous.file_path && previous.file_path !== row.file_path) {
      await removeMediaFiles(supabase, [previous.file_path]);
    }
  }

  return ok(id);
}

export async function deleteBook(id: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const { data: existing } = await supabase
    .from("books")
    .select("id, cover_path, file_path")
    .eq("id", id)
    .limit(1)
    .maybeSingle();
  if (!existing) return fail("notFound");

  const { error } = await supabase.from("books").delete().eq("id", id);
  if (error) return dbError(error);

  await removeCovers(supabase, [existing.cover_path]);
  await removeMediaFiles(supabase, [existing.file_path]);
  return ok(id);
}

// ---------------------------------------------------------------------------
// Autores
// ---------------------------------------------------------------------------

export async function saveAuthor(input: AuthorPayload): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const raw = emptyToNull(trimPayload(input), ["bio", "photo_path"]);
  const parsed = authorSchema.safeParse(raw);
  if (!parsed.success) return fail("validation", firstIssue(parsed.error));

  const data = parsed.data;
  const slug = await uniqueSlug(
    supabase,
    "authors",
    data.slug || slugify(data.name),
    data.id,
  );
  if (!slug) return fail("validation");

  const row = {
    name: data.name,
    slug,
    bio: data.bio,
    photo_path: data.photo_path,
  };

  if (data.id) {
    const { data: existing } = await supabase
      .from("authors")
      .select("photo_path")
      .eq("id", data.id)
      .limit(1)
      .maybeSingle();

    const { error } = await supabase
      .from("authors")
      .update(row)
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) return dbError(error);

    if (existing && existing.photo_path !== row.photo_path) {
      await removeCovers(supabase, [existing.photo_path]);
    }
    return ok(data.id);
  }

  const { data: created, error } = await supabase
    .from("authors")
    .insert(row)
    .select("id")
    .single();
  if (error) return dbError(error);
  return ok(created?.id);
}

export async function deleteAuthor(id: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const { data: existing } = await supabase
    .from("authors")
    .select("id, photo_path")
    .eq("id", id)
    .limit(1)
    .maybeSingle();
  if (!existing) return fail("notFound");

  const { error } = await supabase.from("authors").delete().eq("id", id);
  if (error) return dbError(error);

  await removeCovers(supabase, [existing.photo_path]);
  return ok(id);
}

// ---------------------------------------------------------------------------
// GÃ©neros
// ---------------------------------------------------------------------------

export async function saveGenre(input: GenrePayload): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const parsed = genreSchema.safeParse(trimPayload(input));
  if (!parsed.success) return fail("validation", firstIssue(parsed.error));

  const data = parsed.data;
  const slug = await uniqueSlug(
    supabase,
    "genres",
    data.slug || slugify(data.name),
    data.id,
  );
  if (!slug) return fail("validation");

  const row = { name: data.name, slug };

  if (data.id) {
    const { error } = await supabase
      .from("genres")
      .update(row)
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) return dbError(error);
    return ok(data.id);
  }

  const { data: created, error } = await supabase
    .from("genres")
    .insert(row)
    .select("id")
    .single();
  if (error) return dbError(error);
  return ok(created?.id);
}

export async function deleteGenre(id: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase } = guard.ctx;

  const { data: existing } = await supabase
    .from("genres")
    .select("id")
    .eq("id", id)
    .limit(1)
    .maybeSingle();
  if (!existing) return fail("notFound");

  const { error } = await supabase.from("genres").delete().eq("id", id);
  if (error) return dbError(error);
  return ok(id);
}
