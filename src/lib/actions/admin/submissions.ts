"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { slugify } from "@/lib/format";
import { dbError, requireAdmin } from "./guard";
import { syncGenres, uniqueSlug } from "./helpers";
import { fail, ok, type ActionResult } from "./types";
import type {
  ContentSubmission,
  MovieKind,
} from "@/types/database";

const optionalText = z.string().trim().max(20000).nullable().optional();
const optionalShortText = z.string().trim().max(300).nullable().optional();
const optionalYear = z
  .number()
  .int()
  .min(1900)
  .max(2100)
  .nullable()
  .optional();
const optionalPositiveInt = z
  .number()
  .int()
  .min(1)
  .max(100000)
  .nullable()
  .optional();
const genreIds = z.array(z.string().min(1)).max(100).optional();
const fileField = z.string().max(500).nullable().optional();

const movieSchema = z.object({
  title: z.string().trim().min(1).max(300),
  kind: z.enum(["film", "documentary", "short"]).optional(),
  synopsis: optionalText,
  release_year: optionalYear,
  duration_minutes: optionalPositiveInt,
  age_rating: z.string().trim().max(20).nullable().optional(),
  trailer_url: z.string().trim().max(500).nullable().optional(),
  // Legado: submissões antigas gravavam o link como youtube_url.
  youtube_url: z.string().trim().max(500).nullable().optional(),
  poster_path: fileField,
  genre_ids: genreIds,
});

const seriesSchema = z.object({
  title: z.string().trim().min(1).max(300),
  synopsis: optionalText,
  release_year: optionalYear,
  age_rating: z.string().trim().max(20).nullable().optional(),
  trailer_url: z.string().trim().max(500).nullable().optional(),
  poster_path: fileField,
  genre_ids: genreIds,
});

const bookSchema = z.object({
  title: z.string().trim().min(1).max(300),
  synopsis: optionalText,
  author_id: z.string().min(1).nullable().optional(),
  author_name: optionalShortText,
  cover_path: fileField,
  file_path: fileField,
  format: z.enum(["pdf", "epub"]).optional(),
  pages: z.number().int().min(1).max(100000).nullable().optional(),
  language: z.string().trim().max(20).nullable().optional(),
  publisher: z.string().trim().max(300).nullable().optional(),
  published_at: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  genre_ids: genreIds,
});

const authorSchema = z.object({
  name: z.string().trim().min(1).max(300),
  bio: optionalText,
  photo_path: fileField,
});

function firstIssue(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "invalid";
}

type PromoteResult = { path: string | null; failed?: boolean };

/**
 * Copia um ficheiro do bucket `submissions` para o destino definitivo.
 * Fonte inexistente → caminho nulo (conteúdo aprova-se sem o ficheiro).
 * Falha de upload → `failed` para abortar a aprovação.
 */
async function promoteFile(
  supabase: SupabaseClient,
  from: string | null | undefined,
  bucket: "covers" | "media",
  to: string,
): Promise<PromoteResult> {
  if (!from || /^https?:\/\//.test(from)) return { path: null };

  const { data, error } = await supabase.storage.from("submissions").download(from);
  if (error || !data) return { path: null };

  const { error: uploadError } = await supabase.storage.from(bucket).upload(to, data, {
    upsert: true,
    cacheControl: "3600",
  });
  if (uploadError) return { path: null, failed: true };

  return { path: to };
}

async function removeSubmissionFiles(
  supabase: SupabaseClient,
  paths: (string | null | undefined)[],
) {
  const owned = paths.filter(
    (path): path is string => typeof path === "string" && !!path,
  );
  if (owned.length === 0) return;
  await supabase.storage.from("submissions").remove(owned);
}

async function cleanupUploaded(
  supabase: SupabaseClient,
  paths: (string | null)[],
) {
  const created = paths.filter((path): path is string => !!path);
  if (created.length === 0) return;
  await Promise.all(
    created.map((path) => supabase.storage.from("covers").remove([path])),
  );
  await Promise.all(
    created.map((path) => supabase.storage.from("media").remove([path])),
  );
}

/**
 * Aprova uma submissão: valida o payload, promove os ficheiros para os
 * buckets definitivos e cria o registo no catálogo.
 * Filme/Série são criados como RASCUNHO com o trailer — só o admin
 * publica o conteúdo completo (YouTube/episódios). Livro/Autor publicam
 * de imediato. Só marca como aprovada se a criação no catálogo correr bem.
 */
export async function approveSubmission(id: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase, userId } = guard.ctx;

  const { data: submission, error: loadError } = await supabase
    .from("content_submissions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (loadError) return dbError(loadError);
  if (!submission) return fail("notFound");
  if (submission.status !== "pending") return fail("conflict");

  const sub = submission as ContentSubmission;
  const uploaded: (string | null)[] = [];

  try {
    if (sub.content_type === "movie") {
      const parsed = movieSchema.safeParse(sub.payload);
      if (!parsed.success) return fail("validation", firstIssue(parsed.error));
      const data = parsed.data;

      const slug = await uniqueSlug(supabase, "movies", slugify(data.title));
      if (!slug) return fail("validation");

      const poster = await promoteFile(
        supabase,
        data.poster_path,
        "covers",
        `movies/${slug}-poster.jpg`,
      );
      if (poster.failed) return fail("db", "upload");
      uploaded.push(poster.path);

      const { data: created, error } = await supabase
        .from("movies")
        .insert({
          title: data.title,
          slug,
          kind: (data.kind ?? "film") as MovieKind,
          synopsis: data.synopsis ?? null,
          release_year: data.release_year ?? null,
          duration_minutes: data.duration_minutes ?? null,
          age_rating: data.age_rating ?? null,
          youtube_url: null,
          trailer_url: data.trailer_url ?? data.youtube_url ?? null,
          poster_path: poster.path,
          rating: 0,
          access: "premium",
          status: "draft",
          is_featured: false,
        })
        .select("id")
        .single();
      if (error) return dbError(error);

      const genres = await syncGenres(
        supabase,
        "movie_genres",
        "movie_id",
        created!.id,
        data.genre_ids ?? [],
      );
      if (genres.error) return fail("db", genres.error);

      return await finalize(supabase, sub, userId, uploaded);
    }

    if (sub.content_type === "series") {
      const parsed = seriesSchema.safeParse(sub.payload);
      if (!parsed.success) return fail("validation", firstIssue(parsed.error));
      const data = parsed.data;

      const slug = await uniqueSlug(supabase, "series", slugify(data.title));
      if (!slug) return fail("validation");

      const poster = await promoteFile(
        supabase,
        data.poster_path,
        "covers",
        `series/${slug}-poster.jpg`,
      );
      if (poster.failed) return fail("db", "upload");
      uploaded.push(poster.path);

      const { data: created, error } = await supabase
        .from("series")
        .insert({
          title: data.title,
          slug,
          synopsis: data.synopsis ?? null,
          release_year: data.release_year ?? null,
          age_rating: data.age_rating ?? null,
          trailer_url: data.trailer_url ?? null,
          poster_path: poster.path,
          rating: 0,
          access: "premium",
          status: "draft",
          is_featured: false,
        })
        .select("id")
        .single();
      if (error) return dbError(error);

      const genres = await syncGenres(
        supabase,
        "series_genres",
        "series_id",
        created!.id,
        data.genre_ids ?? [],
      );
      if (genres.error) return fail("db", genres.error);

      return await finalize(supabase, sub, userId, uploaded);
    }

    if (sub.content_type === "book") {
      const parsed = bookSchema.safeParse(sub.payload);
      if (!parsed.success) return fail("validation", firstIssue(parsed.error));
      const data = parsed.data;

      const slug = await uniqueSlug(supabase, "books", slugify(data.title));
      if (!slug) return fail("validation");

      const cover = await promoteFile(
        supabase,
        data.cover_path,
        "covers",
        `books/${slug}-cover.jpg`,
      );
      if (cover.failed) return fail("db", "upload");
      uploaded.push(cover.path);

      const ext = data.format === "epub" ? "epub" : "pdf";
      const file = await promoteFile(
        supabase,
        data.file_path,
        "media",
        `books/${slug}.${ext}`,
      );
      if (file.failed) return fail("db", "upload");
      uploaded.push(file.path);

      // Autor: usa o existente ou cria um a partir do nome indicado.
      let authorId = data.author_id ?? null;
      if (!authorId && data.author_name) {
        const authorSlug = slugify(data.author_name);
        const { data: existing } = await supabase
          .from("authors")
          .select("id")
          .eq("slug", authorSlug)
          .maybeSingle();
        if (existing) {
          authorId = existing.id;
        } else {
          const { data: newAuthor, error: authorError } = await supabase
            .from("authors")
            .insert({ name: data.author_name, slug: authorSlug })
            .select("id")
            .single();
          if (authorError) return dbError(authorError);
          authorId = newAuthor?.id ?? null;
        }
      }

      const { data: created, error } = await supabase
        .from("books")
        .insert({
          title: data.title,
          slug,
          synopsis: data.synopsis ?? null,
          author_id: authorId,
          cover_path: cover.path,
          file_path: file.path,
          format: data.format ?? "pdf",
          pages: data.pages ?? null,
          language: data.language ?? null,
          publisher: data.publisher ?? null,
          published_at: data.published_at ?? null,
          rating: 0,
          access: "premium",
          status: "published",
          is_featured: false,
        })
        .select("id")
        .single();
      if (error) return dbError(error);

      const genres = await syncGenres(
        supabase,
        "book_genres",
        "book_id",
        created!.id,
        data.genre_ids ?? [],
      );
      if (genres.error) return fail("db", genres.error);

      return await finalize(supabase, sub, userId, uploaded);
    }

    if (sub.content_type === "author") {
      const parsed = authorSchema.safeParse(sub.payload);
      if (!parsed.success) return fail("validation", firstIssue(parsed.error));
      const data = parsed.data;

      const slug = await uniqueSlug(supabase, "authors", slugify(data.name));
      if (!slug) return fail("validation");

      const photo = await promoteFile(
        supabase,
        data.photo_path,
        "covers",
        `authors/${slug}-photo.jpg`,
      );
      if (photo.failed) return fail("db", "upload");
      uploaded.push(photo.path);

      const { error } = await supabase.from("authors").insert({
        name: data.name,
        slug,
        bio: data.bio ?? null,
        photo_path: photo.path,
      });
      if (error) return dbError(error);

      return await finalize(supabase, sub, userId, uploaded);
    }

    return fail("validation");
  } catch (error) {
    await cleanupUploaded(supabase, uploaded);
    throw error;
  }
}

/** Marca a submissão como aprovada e limpa os ficheiros enviados. */
async function finalize(
  supabase: SupabaseClient,
  submission: ContentSubmission,
  reviewerId: string,
  uploaded: (string | null)[],
): Promise<ActionResult> {
  const payload = (submission.payload ?? {}) as Record<string, unknown>;
  const originals = ["poster_path", "cover_path", "file_path", "photo_path"]
    .map((key) => payload[key])
    .filter((value): value is string => typeof value === "string" && !!value);

  const { error } = await supabase
    .from("content_submissions")
    .update({
      status: "approved",
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
      review_note: null,
    })
    .eq("id", submission.id);

  if (error) {
    await cleanupUploaded(supabase, uploaded);
    return dbError(error);
  }

  await removeSubmissionFiles(supabase, originals);
  return ok(submission.id);
}

/** Rejeita uma submissão, opcionalmente com motivo (visível ao autor). */
export async function rejectSubmission(
  id: string,
  reason?: string,
): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  const { supabase, userId } = guard.ctx;

  const { data: submission } = await supabase
    .from("content_submissions")
    .select("id, status")
    .eq("id", id)
    .maybeSingle();

  if (!submission) return fail("notFound");
  if (submission.status !== "pending") return fail("conflict");

  const note = reason?.trim() ? reason.trim().slice(0, 500) : null;

  const { error } = await supabase
    .from("content_submissions")
    .update({
      status: "rejected",
      review_note: note,
      reviewed_by: userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return dbError(error);
  return ok(id);
}
