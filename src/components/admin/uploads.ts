import { createClient } from "@/lib/supabase/client";
import { uploadFile } from "@/lib/storage";

/** Envia um ficheiro para o bucket `covers` (capas, posters, fotos). */
export async function uploadToCovers(path: string, file: File): Promise<string> {
  const supabase = createClient();
  const { path: stored, error } = await uploadFile(supabase, "covers", path, file);
  if (error || !stored) throw new Error(error ?? "upload failed");
  return stored;
}

/** Envia um ficheiro para o bucket `media` (PDF/EPUB). */
export async function uploadToMedia(path: string, file: File): Promise<string> {
  const supabase = createClient();
  const { path: stored, error } = await uploadFile(supabase, "media", path, file);
  if (error || !stored) throw new Error(error ?? "upload failed");
  return stored;
}

/**
 * Envia um ficheiro para o bucket `submissions` (conteúdo enviado por
 * utilizadores). O path deve começar com o id do utilizador (RLS exige a
 * pasta própria: `<user_id>/...`).
 */
export async function uploadToSubmissions(
  path: string,
  file: File,
): Promise<string> {
  const supabase = createClient();
  const { path: stored, error } = await uploadFile(
    supabase,
    "submissions",
    path,
    file,
  );
  if (error || !stored) throw new Error(error ?? "upload failed");
  return stored;
}

/** Extensão do ficheiro (sem ponto), com fallback. */
export function fileExtension(file: File, fallback: string): string {
  const match = /\.([a-z0-9]{2,5})$/i.exec(file.name);
  return match ? match[1].toLowerCase() : fallback;
}
