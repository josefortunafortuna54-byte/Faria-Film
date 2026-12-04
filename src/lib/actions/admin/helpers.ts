import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "@/lib/format";

/** Remove espaços em volta de todos os campos string antes da validação. */
export function trimPayload<T extends Record<string, unknown>>(input: T): T {
  const output: Record<string, unknown> = { ...input };
  for (const key of Object.keys(output)) {
    const value = output[key];
    if (typeof value === "string") output[key] = value.trim();
  }
  return output as T;
}

/** Converte campos string vazios em `null` antes da validação. */
export function emptyToNull<T extends Record<string, unknown>>(
  input: T,
  keys: string[],
): T {
  const output: Record<string, unknown> = { ...input };
  for (const key of keys) {
    if (output[key] === "" || output[key] === undefined) output[key] = null;
  }
  return output as T;
}

type SlugTable = "movies" | "series" | "books" | "authors" | "genres";

/**
 * Devolve um slug único na tabela, acrescentando `-2`, `-3`, ... quando
 * já exista outro registo com o mesmo slug.
 */
export async function uniqueSlug(
  supabase: SupabaseClient,
  table: SlugTable,
  slug: string,
  excludeId?: string,
): Promise<string> {
  const base = slugify(slug);
  if (!base) return base;

  let candidate = base;
  for (let attempt = 2; attempt <= 60; attempt++) {
    const { data, error } = await supabase
      .from(table)
      .select("id")
      .eq("slug", candidate)
      .limit(1);

    if (error) return candidate;
    if (!data || data.length === 0) return candidate;
    if (excludeId && data[0]?.id === excludeId) return candidate;

    candidate = `${base}-${attempt}`;
  }

  return `${base}-${Date.now()}`;
}

type GenreJoinTable = "movie_genres" | "series_genres" | "book_genres";
type GenreForeignKey = "movie_id" | "series_id" | "book_id";

/** Substitui as ligações géneros ↔ registo. */
export async function syncGenres(
  supabase: SupabaseClient,
  table: GenreJoinTable,
  foreignKey: GenreForeignKey,
  id: string,
  genreIds: string[],
): Promise<{ error: string | null }> {
  const { error: deleteError } = await supabase
    .from(table)
    .delete()
    .eq(foreignKey, id);
  if (deleteError) return { error: deleteError.message };

  const unique = Array.from(new Set(genreIds.filter(Boolean)));
  if (unique.length === 0) return { error: null };

  const rows = unique.map((genreId) => ({ [foreignKey]: id, genre_id: genreId }));
  const { error: insertError } = await supabase.from(table).insert(rows);
  if (insertError) return { error: insertError.message };

  return { error: null };
}

/** Remove ficheiros do bucket `covers` (melhor esforço). */
export async function removeCovers(
  supabase: SupabaseClient,
  paths: (string | null | undefined)[],
): Promise<void> {
  const valid: string[] = [];
  for (const path of paths) {
    if (path && !path.startsWith("http")) valid.push(path);
  }
  if (valid.length === 0) return;
  await supabase.storage.from("covers").remove(valid);
}

/** Remove ficheiros do bucket `media` (melhor esforço). */
export async function removeMediaFiles(
  supabase: SupabaseClient,
  paths: (string | null | undefined)[],
): Promise<void> {
  const valid: string[] = [];
  for (const path of paths) {
    if (path && !path.startsWith("http")) valid.push(path);
  }
  if (valid.length === 0) return;
  await supabase.storage.from("media").remove(valid);
}
