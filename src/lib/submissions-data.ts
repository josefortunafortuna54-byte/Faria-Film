import type { SupabaseClient } from "@supabase/supabase-js";
import type { ContentSubmission, SubmissionStatus } from "@/types/database";

type SupabaseError = { message: string; code?: string } | null;
type QueryResult = PromiseLike<{ data: unknown; error: SupabaseError }>;

async function list<T>(query: QueryResult): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}

async function one<T>(query: QueryResult): Promise<T | null> {
  const { data, error } = await query;
  if (error) {
    if (error.code === "PGRST116") return null;
    throw new Error(error.message);
  }
  return (data as T | null) ?? null;
}

const SUBMISSION_SELECT =
  "*, profiles:profiles!content_submissions_user_id_fkey(id, display_name, role)";

/** Submissões do próprio utilizador (RLS garante o filtro por utilizador). */
export async function listMySubmissions(
  supabase: SupabaseClient,
): Promise<ContentSubmission[]> {
  return list<ContentSubmission>(
    supabase
      .from("content_submissions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
  );
}

/** Fila de moderação do admin. */
export async function listAdminSubmissions(
  supabase: SupabaseClient,
  options: { status?: SubmissionStatus; limit?: number } = {},
): Promise<ContentSubmission[]> {
  let query = supabase
    .from("content_submissions")
    .select(SUBMISSION_SELECT)
    .order("created_at", { ascending: false })
    .limit(options.limit ?? 200);

  if (options.status) query = query.eq("status", options.status);

  return list<ContentSubmission>(query);
}

export async function getAdminSubmission(
  supabase: SupabaseClient,
  id: string,
): Promise<ContentSubmission | null> {
  return one<ContentSubmission>(
    supabase
      .from("content_submissions")
      .select(SUBMISSION_SELECT)
      .eq("id", id)
      .limit(1)
      .maybeSingle(),
  );
}

/** Quantidade de submissões à espera de revisão (dashboard). */
export async function countPendingSubmissions(
  supabase: SupabaseClient,
): Promise<number> {
  const { count, error } = await supabase
    .from("content_submissions")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (error) throw new Error(error.message);
  return count ?? 0;
}
