"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { questionnaireSchema } from "@/lib/questionnaire";
import { dbError } from "./admin/guard";
import { fail, ok, type ActionResult } from "./admin/types";
import type { SubmissionType } from "@/types/database";

const text = z.string().trim().min(1);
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

const movieSubmissionSchema = z.object({
  title: text.max(300),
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

const seriesSubmissionSchema = z.object({
  title: text.max(300),
  synopsis: optionalText,
  release_year: optionalYear,
  age_rating: z.string().trim().max(20).nullable().optional(),
  trailer_url: z.string().trim().max(500).nullable().optional(),
  poster_path: fileField,
  genre_ids: genreIds,
});

const bookSubmissionSchema = z.object({
  title: text.max(300),
  synopsis: optionalText,
  author_id: z.string().uuid().nullable().optional(),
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

const authorSubmissionSchema = z.object({
  name: text.max(300),
  bio: optionalText,
  photo_path: fileField,
});

const schemas = {
  movie: movieSubmissionSchema,
  series: seriesSubmissionSchema,
  book: bookSubmissionSchema,
  author: authorSubmissionSchema,
} as const;

function firstIssue(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "invalid";
}

/** Os ficheiros enviados têm de estar na pasta do próprio utilizador. */
function assertOwnedPaths(
  userId: string,
  paths: (string | null | undefined)[],
): boolean {
  return paths.every(
    (path) => !path || path.startsWith(`${userId}/`) || /^https?:\/\//.test(path),
  );
}

export type CreateSubmissionInput = {
  content_type: SubmissionType;
  payload: Record<string, unknown>;
};

/**
 * Cria uma submissão de conteúdo. Fica sempre `pending` até um admin
 * aprovar ou rejeitar (RLS garante o estado e a autoria).
 */
export async function createSubmission(
  input: CreateSubmissionInput,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("unauthorized");

  const schema = schemas[input.content_type];
  if (!schema) return fail("validation");

  const parsed = schema.safeParse(input.payload);
  if (!parsed.success) return fail("validation", firstIssue(parsed.error));

  // Questionário de avaliação: obrigatório no CREATE (submissões antigas
  // não têm — por isso a validação fica só aqui e não no approve).
  const questionnaire = questionnaireSchema.safeParse(
    input.payload.questionnaire,
  );
  if (!questionnaire.success) {
    return fail("validation", firstIssue(questionnaire.error));
  }

  const data: Record<string, unknown> = {
    ...(parsed.data as Record<string, unknown>),
    questionnaire: questionnaire.data,
  };
  const owned = assertOwnedPaths(user.id, [
    data.poster_path as string | null | undefined,
    data.cover_path as string | null | undefined,
    data.file_path as string | null | undefined,
    data.photo_path as string | null | undefined,
  ]);
  if (!owned) return fail("validation", "invalid file path");

  const { data: created, error } = await supabase
    .from("content_submissions")
    .insert({
      user_id: user.id,
      content_type: input.content_type,
      payload: data,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) return dbError(error);
  return ok(created?.id);
}

/**
 * Retira uma submissão que ainda não foi aprovada e apaga os ficheiros
 * associados. Submissões aprovadas não podem ser retiradas.
 */
export async function withdrawSubmission(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("unauthorized");

  const { data: submission } = await supabase
    .from("content_submissions")
    .select("id, user_id, status, payload")
    .eq("id", id)
    .maybeSingle();

  if (!submission || submission.user_id !== user.id) return fail("notFound");
  if (submission.status === "approved") return fail("conflict");

  const payload = (submission.payload ?? {}) as Record<string, unknown>;
  const paths = ["poster_path", "cover_path", "file_path", "photo_path"]
    .map((key) => payload[key])
    .filter((value): value is string => typeof value === "string" && !!value);

  await Promise.all(
    paths.map((path) => supabase.storage.from("submissions").remove([path])),
  );

  const { error } = await supabase
    .from("content_submissions")
    .delete()
    .eq("id", id);

  if (error) return dbError(error);
  return ok(id);
}
