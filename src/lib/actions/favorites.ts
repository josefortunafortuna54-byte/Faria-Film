"use server";

import { createClient } from "@/lib/supabase/server";

export type FavoriteTargetType = "movie" | "series" | "book";

const TARGET_TYPES: FavoriteTargetType[] = ["movie", "series", "book"];

export async function toggleFavorite(
  targetType: FavoriteTargetType,
  targetId: string,
  next: boolean,
): Promise<{ ok: boolean; error?: string }> {
  if (!TARGET_TYPES.includes(targetType)) {
    return { ok: false, error: "invalid target type" };
  }
  if (typeof targetId !== "string" || targetId.length === 0) {
    return { ok: false, error: "invalid target id" };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "unauthorized" };

    if (next) {
      const { error } = await supabase.from("favorites").insert({
        user_id: user.id,
        target_type: targetType,
        target_id: targetId,
      });
      // 23505 = já existe (favorito duplicado) — tratar como sucesso.
      if (error && error.code !== "23505") {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    }

    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("target_type", targetType)
      .eq("target_id", targetId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "unknown" };
  }
}
