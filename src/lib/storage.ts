import type { SupabaseClient } from "@supabase/supabase-js";

export function publicCoverUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base}/storage/v1/object/public/covers/${path}`;
}

/** URL pública de um ficheiro enviado por um utilizador (bucket `submissions`). */
export function publicSubmissionUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base}/storage/v1/object/public/submissions/${path}`;
}

export async function signedMediaUrl(
  supabase: SupabaseClient,
  path: string | null | undefined,
  expiresIn = 3600,
): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const { data } = await supabase.storage
    .from("media")
    .createSignedUrl(path, expiresIn);
  return data?.signedUrl ?? null;
}

export async function signedProofUrl(
  supabase: SupabaseClient,
  path: string | null | undefined,
  expiresIn = 3600,
): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const { data } = await supabase.storage
    .from("proofs")
    .createSignedUrl(path, expiresIn);
  return data?.signedUrl ?? null;
}

export async function uploadFile(
  supabase: SupabaseClient,
  bucket: string,
  path: string,
  file: File,
): Promise<{ path: string | null; error: string | null }> {
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: true,
    cacheControl: "3600",
  });
  if (error) return { path: null, error: error.message };
  return { path, error: null };
}
