import type { SupabaseClient } from "@supabase/supabase-js";
import type { Genre, ReadingProgress } from "@/types/database";
import { getGenres, isHiddenGenreSlug } from "@/lib/queries";
import { signedMediaUrl } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";

export async function getBookProgress(
  supabase: SupabaseClient,
  userId: string,
  bookId: string,
): Promise<ReadingProgress | null> {
  const { data, error } = await supabase
    .from("reading_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("book_id", bookId)
    .limit(1);

  if (error) return null;
  return (data?.[0] as ReadingProgress | undefined) ?? null;
}

export async function getBookGenres(
  supabase: SupabaseClient,
  bookId: string,
): Promise<Genre[]> {
  const { data, error } = await supabase
    .from("book_genres")
    .select("genres(id, name, slug, created_at)")
    .eq("book_id", bookId);

  if (error) return [];
  return (data ?? [])
    .map((row) => row.genres as unknown as Genre | null)
    .filter((genre): genre is Genre => Boolean(genre?.id))
    .filter((genre) => !isHiddenGenreSlug(genre.slug));
}

export async function listBookGenres(
  supabase: SupabaseClient,
): Promise<Genre[]> {
  const { data, error } = await supabase
    .from("book_genres")
    .select("genres(id, name, slug, created_at)");

  if (error) return getGenres(supabase);

  const unique = new Map<string, Genre>();
  for (const row of data ?? []) {
    const genre = row.genres as unknown as Genre | null;
    if (genre?.id && !isHiddenGenreSlug(genre.slug)) unique.set(genre.id, genre);
  }

  return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getBookFileUrl(
  supabase: SupabaseClient,
  path: string | null,
): Promise<string | null> {
  if (!path) return null;

  const url = await signedMediaUrl(supabase, path);
  if (url) return url;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return null;

  try {
    return await signedMediaUrl(createAdminClient(), path);
  } catch {
    return null;
  }
}
