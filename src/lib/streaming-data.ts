import type { SupabaseClient } from "@supabase/supabase-js";
import type { Locale } from "@/i18n/config";
import { localizedTitle } from "@/i18n/content";
import { localePath } from "@/i18n/paths";
import type { Book, Genre, Movie, Series } from "@/types/database";
import { getFavorites, getWatchHistory } from "@/lib/queries";

type MovieGenreLink = { movie_id: string; genre_id: string };
type SeriesGenreLink = { series_id: string; genre_id: string };
type GenreEmbedRow = { genres: Genre };
type EpisodeSlugRow = {
  id: string;
  number: number;
  seasons: { number: number; series: { slug: string } } | null;
};

async function selectIn<T>(
  supabase: SupabaseClient,
  table: string,
  ids: string[],
  select: string,
): Promise<T[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from(table)
    .select(select)
    .in("id", ids)
    .eq("status", "published");
  if (error) return [];
  return (data ?? []) as T[];
}

function orderByIds<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const map = new Map(items.map((item) => [item.id, item]));
  const ordered: T[] = [];
  for (const id of ids) {
    const item = map.get(id);
    if (item) ordered.push(item);
  }
  return ordered;
}

// ---------------------------------------------------------------------------
// Géneros e títulos relacionados
// ---------------------------------------------------------------------------

export async function getMovieGenres(
  supabase: SupabaseClient,
  movieId: string,
): Promise<Genre[]> {
  const { data, error } = await supabase
    .from("movie_genres")
    .select("genres!inner(*)")
    .eq("movie_id", movieId);
  if (error) return [];
  return dedupeGenres((data ?? []) as unknown as GenreEmbedRow[]);
}

export async function getSeriesGenres(
  supabase: SupabaseClient,
  seriesId: string,
): Promise<Genre[]> {
  const { data, error } = await supabase
    .from("series_genres")
    .select("genres!inner(*)")
    .eq("series_id", seriesId);
  if (error) return [];
  return dedupeGenres((data ?? []) as unknown as GenreEmbedRow[]);
}

function dedupeGenres(rows: GenreEmbedRow[]): Genre[] {
  const seen = new Set<string>();
  const genres: Genre[] = [];
  for (const row of rows) {
    if (!row.genres || seen.has(row.genres.id)) continue;
    seen.add(row.genres.id);
    genres.push(row.genres);
  }
  return genres;
}

export async function getRelatedMovies(
  supabase: SupabaseClient,
  movie: Movie,
  limit = 8,
): Promise<Movie[]> {
  const { data: links } = await supabase
    .from("movie_genres")
    .select("movie_id, genre_id")
    .eq("movie_id", movie.id);

  const genreIds = Array.from(
    new Set(((links ?? []) as MovieGenreLink[]).map((link) => link.genre_id)),
  );

  if (genreIds.length > 0) {
    const { data: sameGenre } = await supabase
      .from("movie_genres")
      .select("movie_id")
      .in("genre_id", genreIds)
      .neq("movie_id", movie.id);

    const ids = Array.from(
      new Set(
        ((sameGenre ?? []) as { movie_id: string }[]).map((link) => link.movie_id),
      ),
    );

    if (ids.length > 0) {
      const { data, error } = await supabase
        .from("movies")
        .select("*")
        .in("id", ids)
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (!error && data && data.length > 0) return data as Movie[];
    }
  }

  const { data, error } = await supabase
    .from("movies")
    .select("*")
    .eq("status", "published")
    .neq("id", movie.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as Movie[];
}

export async function getRelatedSeries(
  supabase: SupabaseClient,
  series: Series,
  limit = 8,
): Promise<Series[]> {
  const { data: links } = await supabase
    .from("series_genres")
    .select("series_id, genre_id")
    .eq("series_id", series.id);

  const genreIds = Array.from(
    new Set(((links ?? []) as SeriesGenreLink[]).map((link) => link.genre_id)),
  );

  if (genreIds.length > 0) {
    const { data: sameGenre } = await supabase
      .from("series_genres")
      .select("series_id")
      .in("genre_id", genreIds)
      .neq("series_id", series.id);

    const ids = Array.from(
      new Set(
        ((sameGenre ?? []) as { series_id: string }[]).map((link) => link.series_id),
      ),
    );

    if (ids.length > 0) {
      const { data, error } = await supabase
        .from("series")
        .select("*")
        .in("id", ids)
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (!error && data && data.length > 0) return data as Series[];
    }
  }

  const { data, error } = await supabase
    .from("series")
    .select("*")
    .eq("status", "published")
    .neq("id", series.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as Series[];
}

// ---------------------------------------------------------------------------
// Favoritos resolvidos (filmes, séries e livros)
// ---------------------------------------------------------------------------

export type ResolvedFavorites = {
  movies: Movie[];
  series: Series[];
  books: Book[];
};

export async function getFavoritesResolved(
  supabase: SupabaseClient,
  userId: string,
): Promise<ResolvedFavorites> {
  const favorites = await getFavorites(supabase, userId);
  const movieIds = favorites
    .filter((entry) => entry.target_type === "movie")
    .map((entry) => entry.target_id);
  const seriesIds = favorites
    .filter((entry) => entry.target_type === "series")
    .map((entry) => entry.target_id);
  const bookIds = favorites
    .filter((entry) => entry.target_type === "book")
    .map((entry) => entry.target_id);

  const [movies, series, books] = await Promise.all([
    selectIn<Movie>(supabase, "movies", movieIds, "*"),
    selectIn<Series>(supabase, "series", seriesIds, "*"),
    selectIn<Book>(supabase, "books", bookIds, "*, authors(id, name, slug)"),
  ]);

  return {
    movies: orderByIds(movies, movieIds),
    series: orderByIds(series, seriesIds),
    books: orderByIds(books, bookIds),
  };
}

// ---------------------------------------------------------------------------
// Histórico de visualização resolvido (com links navegáveis)
// ---------------------------------------------------------------------------

export type ResolvedWatchItem = {
  id: string;
  kind: "movie" | "episode";
  title: string;
  imagePath: string | null;
  progressSeconds: number;
  durationSeconds: number;
  seasonNumber: number | null;
  episodeNumber: number | null;
  href: string;
  updatedAt: string;
};

export async function getWatchHistoryResolved(
  supabase: SupabaseClient,
  userId: string,
  locale: Locale,
): Promise<ResolvedWatchItem[]> {
  const history = await getWatchHistory(supabase, userId);
  if (history.length === 0) return [];

  const movieIds = Array.from(
    new Set(
      history
        .filter((entry) => entry.content_type === "movie")
        .map((entry) => entry.content_id),
    ),
  );
  const episodeIds = Array.from(
    new Set(
      history
        .filter((entry) => entry.content_type === "episode")
        .map((entry) => entry.content_id),
    ),
  );

  const [movieRows, episodeRows] = await Promise.all([
    movieIds.length > 0
      ? supabase.from("movies").select("id, slug").in("id", movieIds)
      : Promise.resolve({ data: [] as { id: string; slug: string }[], error: null }),
    episodeIds.length > 0
      ? supabase
          .from("episodes")
          .select("id, number, seasons(number, series(slug))")
          .in("id", episodeIds)
      : Promise.resolve({ data: [] as EpisodeSlugRow[], error: null }),
  ]);

  const movieSlugs = new Map<string, string>();
  for (const row of ((movieRows.data ?? []) as { id: string; slug: string }[])) {
    movieSlugs.set(row.id, row.slug);
  }

  const episodeInfo = new Map<
    string,
    { seasonNumber: number; episodeNumber: number; seriesSlug: string }
  >();
  for (const row of ((episodeRows.data ?? []) as EpisodeSlugRow[])) {
    if (!row.seasons || !row.seasons.series) continue;
    episodeInfo.set(row.id, {
      seasonNumber: row.seasons.number,
      episodeNumber: row.number,
      seriesSlug: row.seasons.series.slug,
    });
  }

  const items: ResolvedWatchItem[] = [];
  for (const entry of history) {
    if (!entry.title_snapshot) continue;

    if (entry.content_type === "movie") {
      const slug = movieSlugs.get(entry.content_id);
      if (!slug) continue;
      items.push({
        id: entry.id,
        kind: "movie",
        title: localizedTitle({ slug, title: entry.title_snapshot }, locale),
        imagePath: entry.image_snapshot,
        progressSeconds: entry.progress_seconds,
        durationSeconds: entry.duration_seconds,
        seasonNumber: null,
        episodeNumber: null,
        href: localePath(locale, `/filmes/${slug}`),
        updatedAt: entry.updated_at,
      });
      continue;
    }

    const info = episodeInfo.get(entry.content_id);
    if (!info) continue;
    items.push({
      id: entry.id,
      kind: "episode",
      title: entry.title_snapshot,
      imagePath: entry.image_snapshot,
      progressSeconds: entry.progress_seconds,
      durationSeconds: entry.duration_seconds,
      seasonNumber: info.seasonNumber,
      episodeNumber: info.episodeNumber,
      href: localePath(
        locale,
        `/series/${info.seriesSlug}?temporada=${info.seasonNumber}&episodio=${info.episodeNumber}`,
      ),
      updatedAt: entry.updated_at,
    });
  }

  return items;
}
