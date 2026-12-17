import type { SupabaseClient } from "@supabase/supabase-js";
import { signedMediaUrl } from "./storage";
import { createAdminClient } from "./supabase/admin";

/**
 * URL assinada de um ficheiro do bucket `media` (vídeos, PDFs).
 * Tenta com a sessão atual e, se falhar (RLS), com a service role.
 * Chamado apenas em Server Components / Server Actions.
 */
export async function mediaFileUrl(
  supabase: SupabaseClient,
  path: string | null | undefined,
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
