import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Crown, Lock, Play, Star, Tv } from "lucide-react";
import { cn } from "@/lib/utils";
import { FavoriteButton } from "@/components/favorite/favorite-button";
import { JsonLd } from "@/components/seo/jsonld";
import { YoutubePlayer } from "@/components/player/youtube-player";
import { TrailerPlayer } from "@/components/player/trailer-player";
import { FilePlayer } from "@/components/player/file-player";
import { MediaCard } from "@/components/media/media-card";
import { SectionHeader } from "@/components/media/row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localizeContent, localizeContentList, localizeGenres } from "@/i18n/content";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import {
  getActiveSubscription,
  getSeriesBySlug,
  isFavorite,
} from "@/lib/queries";
import { getRelatedSeries, getSeriesGenres } from "@/lib/streaming-data";
import { mediaFileUrl } from "@/lib/media-files";
import { publicCoverUrl } from "@/lib/storage";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";
import { breadcrumbJsonLd, tvSeriesJsonLd } from "@/lib/jsonld";
import { formatMinutes, previewSource } from "@/lib/format";
import type { Genre, Series, Season, Episode } from "@/types/database";

type SeriesWithSeasons = Series & { seasons: (Season & { episodes: Episode[] })[] };

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  try {
    const supabase = await createClient();
    const series = await getSeriesBySlug(supabase, slug);
    if (!series) return {};
    const localized = localizeContent(series, locale);
    return {
      title: localized.title,
      description: localized.synopsis ?? undefined,
      alternates: localizedAlternates(locale, `/series/${slug}`),
      openGraph: pageOpenGraph(locale, `/series/${slug}`),
    };
  } catch {
    return {};
  }
}

type DetailData = {
  series: SeriesWithSeasons;
  genres: Genre[];
  related: Series[];
  favorite: boolean;
  hasPremium: boolean;
  userId: string | null;
};

function readNumber(value: string | string[] | undefined): number {
  if (typeof value !== "string") return Number.NaN;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export default async function SeriesDetailPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const sp = await searchParams;
  const seasonParam = readNumber(sp.temporada);
  const episodeParam = readNumber(sp.episodio);

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let data: DetailData | null = null;
  let failed = false;
  let supabaseRef: SupabaseClient | null = null;

  try {
    const supabase = await createClient();
    supabaseRef = supabase;
    const fetched = await getSeriesBySlug(supabase, slug);
    if (fetched) {
      const series = localizeContent(fetched, locale);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const needsPremium =
        series.access === "premium" ||
        series.seasons.some((season) =>
          season.episodes.some((episode) => episode.access === "premium"),
        );

      const [genres, related, favorite, subscription] = await Promise.all([
        getSeriesGenres(supabase, series.id),
        getRelatedSeries(supabase, series),
        user
          ? isFavorite(supabase, user.id, "series", series.id)
          : Promise.resolve(false),
        user && needsPremium
          ? getActiveSubscription(supabase, user.id)
          : Promise.resolve(null),
      ]);

      data = {
        series,
        genres: localizeGenres(genres, dict.genres),
        related: localizeContentList(related, locale),
        favorite,
        hasPremium: Boolean(subscription),
        userId: user?.id ?? null,
      };
    }
  } catch {
    failed = true;
  }

  if (failed) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-16 md:px-8">
        <ErrorState
          title={dict.common.error}
          description={dict.common.errorDescription}
        />
      </div>
    );
  }
  if (!data) notFound();

  const { series, genres, related, favorite, hasPremium, userId } = data;

  const seasons = series.seasons;
  const activeSeason =
    seasons.find((season) => season.number === seasonParam) ?? seasons[0] ?? null;
  const activeEpisode =
    activeSeason && !Number.isNaN(episodeParam)
      ? activeSeason.episodes.find((episode) => episode.number === episodeParam) ??
        null
      : null;

  const nextEpisode =
    activeSeason && activeEpisode
      ? activeSeason.episodes[
          activeSeason.episodes.findIndex(
            (episode) => episode.id === activeEpisode.id,
          ) + 1
        ] ?? null
      : null;

  const episodeLocked = (episode: Episode) =>
    (series.access === "premium" || episode.access === "premium") && !hasPremium;
  const canWatchEpisode = activeEpisode ? !episodeLocked(activeEpisode) : false;

  // Episódio como ficheiro do projeto (bucket `media`); YouTube é fallback.
  const episodeFileUrl =
    canWatchEpisode && supabaseRef && activeEpisode?.video_path
      ? await mediaFileUrl(supabaseRef, activeEpisode.video_path)
      : null;

  const backdrop = publicCoverUrl(series.backdrop_path ?? series.poster_path);
  const poster = publicCoverUrl(series.poster_path);
  const meta = [series.release_year ? String(series.release_year) : "", series.age_rating ?? ""].filter(
    Boolean,
  );

  return (
    <div className="pb-14">
      <JsonLd
        data={[
          breadcrumbJsonLd(locale, [
            { name: dict.nav.home, path: "/" },
            { name: dict.nav.series, path: "/series" },
            { name: series.title, path: `/series/${series.slug}` },
          ]),
          tvSeriesJsonLd({
            locale,
            slug: series.slug,
            path: `/series/${series.slug}`,
            title: series.title,
            description: series.synopsis,
            image: poster,
            releaseYear: series.release_year,
            genres: genres.map((genre) => genre.name),
          }),
        ]}
      />
      <section className="relative isolate overflow-hidden">
        <div className="relative min-h-[44vh] w-full md:min-h-[52vh]">
          {backdrop ? (
            <Image
              src={backdrop}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-ink-800 via-ink-900 to-black" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/80 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-ink-950 to-transparent" />
        </div>

        <div className="absolute inset-0">
          <div className="mx-auto flex h-full max-w-[1600px] flex-col justify-end px-4 pb-8 pt-20 md:px-8 md:pb-10">
            <div className="max-w-3xl animate-fade-in-up">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={series.access === "premium" ? "premium" : "free"}>
                  {series.access === "premium" ? dict.common.premium : dict.common.free}
                </Badge>
                {meta.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-xs font-medium text-mist-300 backdrop-blur"
                  >
                    {item}
                  </span>
                ))}
                {seasons.length > 0 && (
                  <span className="rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-xs font-medium text-mist-300 backdrop-blur">
                    {seasons.length} {dict.common.seasons.toLowerCase()}
                  </span>
                )}
                {series.rating > 0 && (
                  <span className="flex items-center gap-1 rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-xs font-bold text-gold-400 backdrop-blur">
                    <Star size={11} fill="currentColor" aria-hidden="true" />
                    {series.rating.toFixed(1)}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-start gap-4">
                <h1 className="text-3xl font-black leading-[1.05] tracking-tight text-white md:text-5xl">
                  {series.title}
                </h1>
                <FavoriteButton
                  targetType="series"
                  targetId={series.id}
                  initialFavorite={favorite}
                  className="ml-auto mt-1 shrink-0"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1600px] gap-10 px-4 pt-8 md:px-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-12">
          <div className="flex flex-col gap-4">
            {!activeSeason ? (
              <EmptyState
                title={dict.common.empty}
                description={dict.common.emptyDescription}
                icon={<Tv size={26} aria-hidden="true" />}
              />
            ) : !activeEpisode ? (
              <EmptyState
                title={dict.streaming.selectEpisode}
                icon={<Play size={26} aria-hidden="true" />}
              />
            ) : !canWatchEpisode ? (
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-ink-900/70 px-6 py-12 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
                  {userId ? (
                    <Crown size={26} aria-hidden="true" />
                  ) : (
                    <Lock size={26} aria-hidden="true" />
                  )}
                </span>
                <p className="max-w-md text-base font-semibold text-white">
                  {userId ? dict.streaming.premiumToWatch : dict.streaming.loginToWatch}
                </p>
                <Link href={userId ? href("/premium") : localePath(locale, `/entrar?next=${encodeURIComponent(localePath(locale, `/series/${series.slug}`))}`)}>
                  <Button size="lg">
                    {userId ? dict.premium.subscribe : dict.nav.login}
                  </Button>
                </Link>
              </div>
            ) : episodeFileUrl ? (
              <FilePlayer
                url={episodeFileUrl}
                title={`${series.title} — ${activeEpisode.title}`}
                trackProgress={Boolean(userId)}
                content={{
                  type: "episode",
                  id: activeEpisode.id,
                  title: `${series.title} · ${activeEpisode.title}`,
                  imagePath: activeEpisode.poster_path ?? series.poster_path,
                }}
              />
            ) : activeEpisode.youtube_url ? (
              <YoutubePlayer
                url={activeEpisode.youtube_url}
                title={`${series.title} — ${activeEpisode.title}`}
                trackProgress={Boolean(userId)}
                content={{
                  type: "episode",
                  id: activeEpisode.id,
                  title: `${series.title} · ${activeEpisode.title}`,
                  imagePath: activeEpisode.poster_path ?? series.poster_path,
                }}
              />
            ) : (
              <EmptyState
                title={dict.streaming.noVideo}
                icon={<Play size={26} aria-hidden="true" />}
              />
            )}

            {nextEpisode && activeSeason && canWatchEpisode && (
              <Link
                href={href(
                  `/series/${series.slug}?temporada=${activeSeason.number}&episodio=${nextEpisode.number}`,
                )}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-ink-900/70 p-3 transition hover:border-white/25 hover:bg-ink-800"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white">
                  <Play size={15} fill="currentColor" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-mist-500">
                    {dict.streaming.upNext}
                  </span>
                  <span className="block truncate text-sm font-semibold text-white">
                    {nextEpisode.title}
                  </span>
                </span>
              </Link>
            )}
          </div>

          {series.trailer_url && (
            <section aria-label={dict.streaming.trailer}>
              <SectionHeader title={dict.streaming.trailer} />
              <TrailerPlayer
                url={series.trailer_url}
                title={`${series.title} — ${dict.streaming.trailer}`}
                poster={backdrop ?? poster}
              />
            </section>
          )}

          <section aria-label={dict.streaming.synopsis}>
            <div className="flex flex-col gap-6 md:flex-row md:gap-8">
              {poster && (
                <div className="relative aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-xl bg-ink-800 ring-1 ring-white/10">
                  <Image
                    src={poster}
                    alt={series.title}
                    fill
                    sizes="160px"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="flex items-center gap-3 text-lg font-bold text-white md:text-xl">
                  <span className="h-5 w-1 rounded-full bg-brand-500" aria-hidden="true" />
                  {dict.streaming.synopsis}
                </h2>
                {series.synopsis && (
                  <p className="mt-4 max-w-3xl text-sm leading-relaxed text-mist-300 md:text-base">
                    {series.synopsis}
                  </p>
                )}
                {genres.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {genres.map((genre) => (
                      <Link key={genre.id} href={href(`/series?genero=${genre.slug}`)}>
                        <Badge tone="neutral">{genre.name}</Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {related.length > 0 && (
            <section aria-label={dict.streaming.related}>
              <SectionHeader title={dict.streaming.related} />
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {related.map((item) => (
                  <li key={item.id}>
                    <MediaCard
                      href={href(`/series/${item.slug}`)}
                      title={item.title}
                      subtitle={item.release_year ? String(item.release_year) : null}
                      imageUrl={publicCoverUrl(item.poster_path)}
                      previewUrl={previewSource(item)}
                      access={item.access}
                      rating={item.rating}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <h2 className="flex items-center gap-3 text-lg font-bold text-white">
            <span className="h-5 w-1 rounded-full bg-brand-500" aria-hidden="true" />
            {dict.common.episodes}
          </h2>

          {seasons.length > 1 && (
            <nav
              aria-label={dict.common.seasons}
              className="flex flex-wrap gap-2"
            >
              {seasons.map((season) => {
                const active = season.id === activeSeason?.id;
                return (
                  <Link
                    key={season.id}
                    href={href(`/series/${series.slug}?temporada=${season.number}`)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-sm font-semibold transition",
                      active
                        ? "border-brand-500 bg-brand-500 text-white"
                        : "border-white/10 text-mist-300 hover:border-white/30 hover:text-white",
                    )}
                  >
                    {season.title ?? `${dict.common.season} ${season.number}`}
                  </Link>
                );
              })}
            </nav>
          )}

          {activeSeason && activeSeason.episodes.length > 0 ? (
            <ol className="flex flex-col gap-2">
              {activeSeason.episodes.map((episode) => {
                const locked = episodeLocked(episode);
                const active = episode.id === activeEpisode?.id;
                return (
                  <li key={episode.id}>
                    <Link
                      href={href(
                        `/series/${series.slug}?temporada=${activeSeason.number}&episodio=${episode.number}`,
                      )}
                      aria-current={active ? "true" : undefined}
                      aria-label={`${dict.streaming.watchEpisode}: ${episode.title}`}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border p-3 transition",
                        active
                          ? "border-brand-500/60 bg-brand-500/10"
                          : "border-white/5 bg-ink-900/70 hover:border-white/15 hover:bg-ink-800",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                          active ? "bg-brand-500 text-white" : "bg-ink-700 text-mist-300",
                        )}
                        aria-hidden="true"
                      >
                        {episode.number}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-white">
                          {episode.title}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-mist-400">
                          <span>
                            {dict.common.episode} {episode.number}
                          </span>
                          {episode.duration_minutes ? (
                            <span>{formatMinutes(episode.duration_minutes)}</span>
                          ) : null}
                          {episode.access === "premium" && (
                            <Badge tone="premium">{dict.common.premium}</Badge>
                          )}
                        </span>
                      </span>
                      {locked ? (
                        <Lock size={16} className="shrink-0 text-mist-500" aria-hidden="true" />
                      ) : (
                        <Play
                          size={16}
                          className={cn("shrink-0", active ? "text-brand-400" : "text-mist-400")}
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ol>
          ) : (
            <EmptyState title={dict.common.empty} description={dict.common.emptyDescription} />
          )}
        </aside>
      </div>
    </div>
  );
}
