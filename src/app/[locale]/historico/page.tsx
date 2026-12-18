import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, Clock, Film, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { clearHistory } from "@/lib/actions/history";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { getWatchHistoryResolved } from "@/lib/streaming-data";
import { publicCoverUrl } from "@/lib/storage";
import { formatMinutes } from "@/lib/format";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.history.title };
}

export default async function HistoryPage({ params, searchParams }: Props) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;

  const sp = await searchParams;
  const cleared = sp.limpo === "1";

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let items: Awaited<ReturnType<typeof getWatchHistoryResolved>> = [];
  let failed = false;
  let needsLogin = false;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      needsLogin = true;
    } else {
      items = await getWatchHistoryResolved(supabase, user.id, locale);
    }
  } catch {
    failed = true;
  }

  if (needsLogin) redirect(localePath(locale, `/entrar?next=${encodeURIComponent(href("/historico"))}`));

  async function handleClear() {
    "use server";
    await clearHistory();
    redirect(`${localePath(locale, "/historico")}?limpo=1`);
  }

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-black tracking-tight text-white md:text-4xl">
            <Clock size={28} className="text-brand-400" aria-hidden="true" />
            {dict.history.watchHistory}
          </h1>
          <p className="mt-2 text-sm text-mist-400">{dict.history.emptyDescription}</p>
        </div>

        {items.length > 0 && (
          <form action={handleClear}>
            <Button type="submit" variant="danger" size="sm">
              <Trash2 size={15} aria-hidden="true" />
              {dict.history.clear}
            </Button>
          </form>
        )}
      </header>

      {cleared && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-xl border border-success-500/30 bg-success-500/10 px-4 py-3 text-sm font-medium text-success-400"
        >
          <CheckCircle2 size={16} aria-hidden="true" />
          {dict.history.cleared}
        </p>
      )}

      <div className="mt-8">
        {failed ? (
          <ErrorState
            title={dict.common.error}
            description={dict.common.errorDescription}
          />
        ) : items.length === 0 ? (
          <EmptyState
            title={dict.history.empty}
            description={dict.history.emptyDescription}
            icon={<Play size={26} aria-hidden="true" />}
            action={
              <Link
                href={href("/filmes")}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition hover:bg-brand-600"
              >
                {dict.streaming.movies}
              </Link>
            }
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const progress =
                item.durationSeconds > 0
                  ? Math.min(
                      100,
                      Math.max(0, (item.progressSeconds / item.durationSeconds) * 100),
                    )
                  : 0;

              const parts: string[] = [];
              if (item.kind === "episode") {
                if (item.seasonNumber !== null) {
                  parts.push(`${dict.common.season} ${item.seasonNumber}`);
                }
                if (item.episodeNumber !== null) {
                  parts.push(`${dict.common.episode} ${item.episodeNumber}`);
                }
              } else {
                parts.push(dict.history.movie);
              }
              const duration = formatMinutes(Math.round(item.durationSeconds / 60));
              if (duration) parts.push(duration);

              const image = publicCoverUrl(item.imagePath);

              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="group flex items-center gap-3 rounded-xl border border-white/5 bg-ink-900/80 p-2.5 transition hover:border-white/15 hover:bg-ink-800"
                  >
                    <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-ink-700">
                      {image ? (
                        <Image
                          src={image}
                          alt=""
                          fill
                          sizes="128px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          {item.kind === "episode" ? (
                            <Play size={18} className="text-white/40" aria-hidden="true" />
                          ) : (
                            <Film size={18} className="text-white/40" aria-hidden="true" />
                          )}
                        </div>
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                        <Play size={22} fill="white" className="text-white" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-mist-400">
                        {parts.join(" · ")}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full rounded-full bg-brand-500"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-mist-400">
                          {Math.round(progress)}%
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
