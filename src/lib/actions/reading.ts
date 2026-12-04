"use server";

import { createClient } from "@/lib/supabase/server";

export type SaveReadingProgressInput = {
  bookId: string;
  progress: number;
  location?: Record<string, unknown> | null;
};

export type SaveReadingProgressResult = {
  ok: boolean;
  error?: string;
};

export async function saveReadingProgress(
  input: SaveReadingProgressInput,
): Promise<SaveReadingProgressResult> {
  try {
    if (!input || typeof input.bookId !== "string" || input.bookId.length === 0) {
      return { ok: false, error: "invalid_book" };
    }

    const progress = Number(input.progress);
    if (!Number.isFinite(progress)) {
      return { ok: false, error: "invalid_progress" };
    }

    const clamped = Math.max(0, Math.min(100, Math.round(progress * 100) / 100));
    const location =
      input.location && typeof input.location === "object"
        ? input.location
        : null;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { ok: false, error: "unauthorized" };

    const { error } = await supabase.from("reading_progress").upsert(
      {
        user_id: user.id,
        book_id: input.bookId,
        progress: clamped,
        location,
      },
      { onConflict: "user_id,book_id" },
    );

    if (error) return { ok: false, error: error.message };

    return { ok: true };
  } catch (cause) {
    return {
      ok: false,
      error: cause instanceof Error ? cause.message : "unexpected",
    };
  }
}
