"use server";

import { requireAdmin } from "./guard";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionCode } from "./types";

const ALLOWED_BUCKETS = new Set(["media", "covers"]);

export type AdminUploadResult =
  | { ok: true; data: { path: string } }
  | { ok: false; code?: ActionCode; error?: string; id?: string };

export async function adminUploadFile(formData: FormData): Promise<AdminUploadResult> {
  const { result } = await requireAdmin();
  if (result) return { ok: false, code: result.code, error: result.error, id: result.id };

  const bucket = formData.get("bucket");
  const path = formData.get("path");
  const file = formData.get("file");

  if (typeof bucket !== "string" || !ALLOWED_BUCKETS.has(bucket)) {
    return { ok: false, code: "validation" };
  }
  if (typeof path !== "string" || !path.trim() || path.includes("..")) {
    return { ok: false, code: "validation" };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, code: "validation" };
  }

  const admin = createAdminClient();
  const { error } = await admin.storage.from(bucket).upload(path, file, {
    upsert: true,
    cacheControl: "3600",
    contentType: file.type || undefined,
  });

  if (error) return { ok: false, code: "db", error: error.message };
  return { ok: true, data: { path } };
}
