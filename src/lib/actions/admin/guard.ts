import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { fail, type ActionResult } from "./types";

export type AdminContext = {
  supabase: SupabaseClient;
  userId: string;
};

/**
 * Valida que a sessão pertence a um utilizador com profiles.role = 'admin'.
 * Usada em todas as server actions de administração.
 */
export async function requireAdmin(): Promise<
  | { ctx: AdminContext; result?: undefined }
  | { result: ActionResult; ctx?: undefined }
> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { result: fail("unauthorized") };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") return { result: fail("forbidden") };

  return { ctx: { supabase, userId: user.id } };
}

export function dbError(error: { message: string; code?: string } | null): ActionResult {
  if (!error) return fail("db");
  if (error.code === "23505") return fail("conflict", error.message);
  return fail("db", error.message);
}
