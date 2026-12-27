import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Clock, Crown, Film, Lock, Play, Star } from "lucide-react";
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
  getMovieBySlug,
  isFavorite,
} from "@/lib/queries";
import { getMovieGenres, getRelatedMovies } from "@/lib/streaming-data";
import { mediaFileUrl } from "@/lib/media-files";
import { publicCoverUrl } from "@/lib/storage";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";
import { breadcrumbJsonLd, movieJsonLd } from "@/lib/jsonld";
import { formatMinutes, previewSource } from "@/lib/format";
import type { Genre, Movie } from "@/types/database";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  try {
    const supabase = await createClient();
    const movie = await getMovieBySlug(supabase, slug);
    if (!movie) return {};
    const localized = localizeContent(movie, locale);
    return {
      title: localized.title,
      description: localized.synopsis ?? undefined,
      alternates: localizedAlternates(locale, `/filmes/${slug}`),
      openGraph: pageOpenGraph(locale, `/filmes/${slug}`),
    };
  } catch {
    return {};
  }
}

type DetailData = {
  movie: Movie;
  genres: Genre[];
  related: Movie[];
  favorite: boolean;
  hasPremium: boolean;
  userId: string | null;
};

export default async function MovieDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let data: DetailData | null = null;
  let failed = false;
  let supabaseRef: SupabaseClient | null = null;

  try {
    const supabase = await createClient();
    supabaseRef = supabase;
    const fetched = await getMovieBySlug(supabase, slug);
    if (fetched) {
      const movie = localizeContent(fetched, locale);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [genres, related, favorite, subscription] = await Promise.all([
        getMovieGenres(supabase, movie.id),
        getRelatedMovies(supabase, movie),
        user
          ? isFavorite(supabase, user.id, "movie", movie.id)
          : Promise.resolve(false),
        user && movie.access === "premium"
          ? getActiveSubscription(supabase, user.id)
          : Promise.resolve(null),
      ]);

      data = {
        movie,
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

  const { movie, genres, related, favorite, hasPremium, userId } = data;
  const canWatch = movie.access === "free" || hasPremium;

  // Conteúdo completo como ficheiro do projeto (bucket `media`); YouTube é fallback.
  const fileUrl =
    canWatch && supabaseRef && movie.video_path
      ? await mediaFileUrl(supabaseRef, movie.video_path)
      : null;

  const backdrop = publicCoverUrl(movie.backdrop_path ?? movie.poster_path);
  const poster = publicCoverUrl(movie.poster_path);
  const meta = [
    movie.release_year ? String(movie.release_year) : "",
    formatMinutes(movie.duration_minutes),
    movie.age_rating ?? "",
  ].filter(Boolean);

  return (
    <div className="pb-14">
      <JsonLd
        data={[
          breadcrumbJsonLd(locale, [
            { name: dict.nav.home, path: "/" },
            { name: dict.nav.movies, path: "/filmes" },
            { name: movie.title, path: `/filmes/${movie.slug}` },
          ]),
          movieJsonLd({
            locale,
            slug: movie.slug,
            path: `/filmes/${movie.slug}`,
            title: movie.title,
            description: movie.synopsis,
            image: poster,
            releaseYear: movie.release_year,
            genres: genres.map((genre) => genre.name),
            durationMinutes: movie.duration_minutes,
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
                <Badge tone={movie.access === "premium" ? "premium" : "free"}>
                  {movie.access === "premium" ? dict.common.premium : dict.common.free}
                </Badge>
                {meta.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-xs font-medium text-mist-300 backdrop-blur"
                  >
                    {item}
                  </span>
                ))}
                {movie.rating > 0 && (
                  <span className="flex items-center gap-1 rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-xs font-bold text-gold-400 backdrop-blur">
                    <Star size={11} fill="currentColor" aria-hidden="true" />
                    {movie.rating.toFixed(1)}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-start gap-4">
                <h1 className="text-3xl font-black leading-[1.05] tracking-tight text-white md:text-5xl">
                  {movie.title}
                </h1>
                <FavoriteButton
                  targetType="movie"
                  targetId={movie.id}
                  initialFavorite={favorite}
                  className="ml-auto mt-1 shrink-0"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1600px] flex-col gap-12 px-4 pt-8 md:px-8">
        <div className="max-w-5xl">
          {canWatch ? (
            fileUrl ? (
              <FilePlayer
                url={fileUrl}
                title={movie.title}
                trackProgress={Boolean(userId)}
                content={{
                  type: "movie",
                  id: movie.id,
                  title: movie.title,
                  imagePath: movie.poster_path ?? movie.backdrop_path,
                }}
              />
            ) : movie.youtube_url ? (
              <YoutubePlayer
                url={movie.youtube_url}
                title={movie.title}
                trackProgress={Boolean(userId)}
                content={{
                  type: "movie",
                  id: movie.id,
                  title: movie.title,
                  imagePath: movie.poster_path ?? movie.backdrop_path,
                }}
              />
            ) : (
              <EmptyState
                title={dict.streaming.noVideo}
                icon={<Play size={26} aria-hidden="true" />}
              />
            )
          ) : (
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
              <Link href={userId ? href("/premium") : localePath(locale, `/entrar?next=${encodeURIComponent(localePath(locale, `/filmes/${movie.slug}`))}`)}>
                <Button size="lg">
                  {userId ? dict.premium.subscribe : dict.nav.login}
                </Button>
              </Link>
            </div>
          )}
        </div>

        {movie.trailer_url && (
          <section aria-label={dict.streaming.trailer} className="max-w-5xl">
            <SectionHeader title={dict.streaming.trailer} />
            <TrailerPlayer url={movie.trailer_url} title={`${movie.title} — ${dict.streaming.trailer}`} poster={backdrop ?? poster} />
          </section>
        )}

        <section aria-label={dict.streaming.synopsis}>
          <div className="flex flex-col gap-6 md:flex-row md:gap-8">
            {poster && (
              <div className="relative aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-xl bg-ink-800 ring-1 ring-white/10">
                <Image
                  src={poster}
                  alt={movie.title}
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
              {movie.synopsis && (
                <p className="mt-4 max-w-3xl text-sm leading-relaxed text-mist-300 md:text-base">
                  {movie.synopsis}
                </p>
              )}
              {genres.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {genres.map((genre) => (
                    <Link key={genre.id} href={href(`/filmes?genero=${genre.slug}`)}>
                      <Badge tone="neutral">{genre.name}</Badge>
                    </Link>
                  ))}
                </div>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-mist-400">
                {movie.duration_minutes ? (
                  <span className="flex items-center gap-1.5">
                    <Clock size={15} aria-hidden="true" />
                    {formatMinutes(movie.duration_minutes)}
                  </span>
                ) : null}
                {movie.release_year ? (
                  <span className="flex items-center gap-1.5">
                    <Film size={15} aria-hidden="true" />
                    {movie.release_year}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section aria-label={dict.streaming.related}>
            <SectionHeader title={dict.streaming.related} />
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {related.map((item) => (
                <li key={item.id}>
                  <MediaCard
                    href={href(`/filmes/${item.slug}`)}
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
    </div>
  );
}
