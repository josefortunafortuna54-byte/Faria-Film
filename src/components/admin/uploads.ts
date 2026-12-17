import { createClient } from "@/lib/supabase/client";
import { uploadFile } from "@/lib/storage";
import { adminUploadFile } from "@/lib/actions/admin/upload";

async function uploadAsAdmin(bucket: "covers" | "media", path: string, file: File): Promise<string> {
  const formData = new FormData();
  formData.set("bucket", bucket);
  formData.set("path", path);
  formData.set("file", file);
  const result = await adminUploadFile(formData);
  if (!result.ok) throw new Error(result.error ?? "upload failed");
  return result.data.path;
}

/** Envia um ficheiro para o bucket `covers` (capas, posters, fotos). */
export async function uploadToCovers(path: string, file: File): Promise<string> {
  return uploadAsAdmin("covers", path, file);
}

/** Envia um ficheiro para o bucket `media` (PDF/EPUB/vídeo). */
export async function uploadToMedia(path: string, file: File): Promise<string> {
  return uploadAsAdmin("media", path, file);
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
