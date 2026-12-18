"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import { toggleFavorite } from "@/lib/actions/favorites";
import { cn } from "@/lib/utils";

type Props = {
  targetType: "movie" | "series" | "book";
  targetId: string;
  initialFavorite: boolean;
  className?: string;
};

export function FavoriteButton({
  targetType,
  targetId,
  initialFavorite,
  className,
}: Props) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [favorite, setFavorite] = useState(initialFavorite);
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    if (busy) return;

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push(localePath(locale, `/entrar?next=${encodeURIComponent(pathname)}`));
      return;
    }

    const next = !favorite;
    setFavorite(next);
    setBusy(true);
    try {
      const result = await toggleFavorite(targetType, targetId, next);
      if (!result.ok) throw new Error(result.error);
      toast.success(next ? dict.favorites.added : dict.favorites.removed);
    } catch {
      setFavorite(!next);
      toast.error(dict.common.error);
    } finally {
      setBusy(false);
    }
  }

  const label = favorite ? dict.streaming.removeFavorite : dict.streaming.addFavorite;

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={favorite}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur transition hover:border-white/40 disabled:pointer-events-none disabled:opacity-60",
        favorite && "border-brand-500/60 text-brand-400",
        className,
      )}
    >
      <Heart
        size={19}
        fill={favorite ? "currentColor" : "none"}
        aria-hidden="true"
      />
    </button>
  );
}
