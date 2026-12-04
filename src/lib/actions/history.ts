"use server";

import { createClient } from "@/lib/supabase/server";

export type WatchProgressInput = {
  contentType: "movie" | "episode";
  contentId: string;
  progressSeconds: number;
  durationSeconds: number;
  titleSnapshot: string;
  imageSnapshot: string | null;
};

export async function upsertWatchProgress(
  input: WatchProgressInput,
): Promise<{ ok: boolean }> {
  if (!input || (input.contentType !== "movie" && input.contentType !== "episode")) {
    return { ok: false };
  }
  if (typeof input.contentId !== "string" || input.contentId.length === 0) {
    return { ok: false };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false };

    const duration = Number.isFinite(input.durationSeconds)
      ? Math.max(0, Math.round(input.durationSeconds))
      : 0;
    let progress = Number.isFinite(input.progressSeconds)
      ? Math.max(0, Math.round(input.progressSeconds))
      : 0;
    if (duration > 0) progress = Math.min(progress, duration);

    const { error } = await supabase.from("watch_history").upsert(
      {
        user_id: user.id,
        content_type: input.contentType,
        content_id: input.contentId,
        progress_seconds: progress,
        duration_seconds: duration,
        title_snapshot:
          typeof input.titleSnapshot === "string"
            ? input.titleSnapshot.slice(0, 300)
            : null,
        image_snapshot:
          typeof input.imageSnapshot === "string" ? input.imageSnapshot.slice(0, 500) : null,
      },
      { onConflict: "user_id,content_type,content_id" },
    );
    if (error) return { ok: false };
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function clearHistory(): Promise<{ ok: boolean }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false };

    const { error } = await supabase
      .from("watch_history")
      .delete()
      .eq("user_id", user.id);
    if (error) return { ok: false };
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
