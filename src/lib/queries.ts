import type { SupabaseClient } from "@supabase/supabase-js";
import { escapeLikeValue } from "./format.ts";
import type {
  Author,
  Book,
  Episode,
  Genre,
  Movie,
  MovieKind,
  ReadingProgress,
  Season,
  Series,
  Subscription,
  WatchHistory,
} from "@/types/database";

type Result<T> = { data: T; error: null } | { data: null; error: string };

function fail<T>(message: string): Result<T> {
  return { data: null, error: message };
}

async function exec<T>(
  promise: PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<Result<T>> {
  const { data, error } = await promise;
  if (error) return fail<T>(error.message);
  return { data: data as T, error: null };
}

async function execOrThrow<T>(
  promise: PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T> {
  const { data, error } = await promise;
  if (error) throw new Error(error.message);
  return data as T;
}

export const CATALOG_PAGE_SIZE = 48;
export const SEARCH_PAGE_SIZE = 24;

/** Géneros existentes na BD mas escondidos da frente pública (admin mantém acesso). */
const HIDDEN_GENRE_SLUGS = new Set(["terror"]);

export function isHiddenGenreSlug(slug: string | null | undefined): boolean {
  return Boolean(slug) && HIDDEN_GENRE_SLUGS.has(slug!);
}

export type Paged<T> = { items: T[]; hasMore: boolean };

function paginate<T>(rows: T[], limit: number): Paged<T> {
  return { items: rows.slice(0, limit), hasMore: rows.length > limit };
}

/** Ids dos títulos ligados a um género — filtrado na BD antes do limit. */
async function idsForGenre(
  supabase: SupabaseClient,
  linkTable: string,
  foreignKey: string,
  genreSlug: string,
): Promise<string[]> {
  const rows = await execOrThrow<Record<string, string>[]>(supabase.from(linkTable).select(`${foreignKey}, genres!inner(slug)`).eq("genres.slug", genreSlug));
  return rows.map((row) => row[foreignKey]);
}

// ---------------------------------------------------------------------------
// Catálogo
// ---------------------------------------------------------------------------

export async function getFeaturedTitles(supabase: SupabaseClient) {
  const [movies, series] = await Promise.all([
    exec<Movie[]>(
      supabase
        .from("movies")
        .select("*")
        .eq("status", "published")
        .eq("is_featured", true)
        .order("created_at", { ascending: false })
        .limit(5),
    ),
    exec<Series[]>(
      supabase
        .from("series")
        .select("*")
        .eq("status", "published")
        .eq("is_featured", true)
        .order("created_at", { ascending: false })
        .limit(5),
    ),
  ]);

  const items = [
    ...(movies.data ?? []).map((m) => ({ ...m, kind: "movie" as const })),
    ...(series.data ?? []).map((s) => ({ ...s, kind: "series" as const })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return items.slice(0, 5);
}

export async function getLatestMovies(
  supabase: SupabaseClient,
  limit = 12,
  kind?: MovieKind,
) {
  let builder = supabase
    .from("movies")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (kind) builder = builder.eq("kind", kind);

  const { data } = await exec<Movie[]>(builder);
  return data ?? [];
}

export async function getLatestSeries(supabase: SupabaseClient, limit = 12) {
  const { data } = await exec<Series[]>(
    supabase
      .from("series")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(limit),
  );
  return data ?? [];
}

export async function getLatestBooks(supabase: SupabaseClient, limit = 12) {
  const { data } = await exec<Book[]>(
    supabase
      .from("books")
      .select("*, authors(id, name, slug)")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(limit),
  );
  return data ?? [];
}

export async function listMovies(
  supabase: SupabaseClient,
  options: {
    genreSlug?: string;
    query?: string;
    kind?: MovieKind;
    page?: number;
  } = {},
): Promise<Paged<Movie>> {
  const page = Math.max(1, options.page ?? 1);
  const limit = page * CATALOG_PAGE_SIZE;

  let ids: string[] | null = null;
  if (options.genreSlug) {
    ids = await idsForGenre(supabase, "movie_genres", "movie_id", options.genreSlug);
    if (ids.length === 0) return { items: [], hasMore: false };
  }

  let builder = supabase
    .from("movies")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (options.kind) builder = builder.eq("kind", options.kind);

  const query = options.query ? escapeLikeValue(options.query) : "";
  if (query) builder = builder.ilike("title", `%${query}%`);
  if (ids) builder = builder.in("id", ids);

  const rows = await execOrThrow<Movie[]>(builder.limit(limit + 1));
  return paginate(rows, limit);
}

export async function listSeries(
  supabase: SupabaseClient,
  options: { genreSlug?: string; query?: string; page?: number } = {},
): Promise<Paged<Series>> {
  const page = Math.max(1, options.page ?? 1);
  const limit = page * CATALOG_PAGE_SIZE;

  let ids: string[] | null = null;
  if (options.genreSlug) {
    ids = await idsForGenre(supabase, "series_genres", "series_id", options.genreSlug);
    if (ids.length === 0) return { items: [], hasMore: false };
  }

  let builder = supabase
    .from("series")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  const query = options.query ? escapeLikeValue(options.query) : "";
  if (query) builder = builder.ilike("title", `%${query}%`);
  if (ids) builder = builder.in("id", ids);

  const rows = await execOrThrow<Series[]>(builder.limit(limit + 1));
  return paginate(rows, limit);
}

export async function listBooks(
  supabase: SupabaseClient,
  options: { genreSlug?: string; query?: string; page?: number } = {},
): Promise<Paged<Book>> {
  const page = Math.max(1, options.page ?? 1);
  const limit = page * CATALOG_PAGE_SIZE;

  let ids: string[] | null = null;
  if (options.genreSlug) {
    ids = await idsForGenre(supabase, "book_genres", "book_id", options.genreSlug);
    if (ids.length === 0) return { items: [], hasMore: false };
  }

  let builder = supabase
    .from("books")
    .select("*, authors(id, name, slug)")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  const query = options.query ? escapeLikeValue(options.query) : "";
  if (query) builder = builder.ilike("title", `%${query}%`);
  if (ids) builder = builder.in("id", ids);

  const rows = await execOrThrow<Book[]>(builder.limit(limit + 1));
  return paginate(rows, limit);
}

export async function getGenres(supabase: SupabaseClient) {
  const { data } = await exec<Genre[]>(
    supabase.from("genres").select("*").order("name"),
  );
  return (data ?? []).filter((genre) => !isHiddenGenreSlug(genre.slug));
}

// ---------------------------------------------------------------------------
// Detalhe
// ---------------------------------------------------------------------------

export async function getMovieBySlug(supabase: SupabaseClient, slug: string) {
  const { data, error } = await exec<Movie[]>(
    supabase.from("movies").select("*").eq("slug", slug).limit(1),
  );
  return error ? null : (data?.[0] ?? null);
}

export async function getSeriesBySlug(supabase: SupabaseClient, slug: string) {
  const { data, error } = await exec<Series[]>(
    supabase.from("series").select("*").eq("slug", slug).limit(1),
  );
  if (error || !data?.[0]) return null;
  const series = data[0];

  const seasons = await exec<Season[]>(
    supabase
      .from("seasons")
      .select("*")
      .eq("series_id", series.id)
      .order("number"),
  );

  const seasonList = seasons.data ?? [];
  const episodes = await exec<Episode[]>(
    supabase
      .from("episodes")
      .select("*")
      .in(
        "season_id",
        seasonList.map((s) => s.id),
      )
      .eq("status", "published")
      .order("number"),
  );

  return {
    ...series,
    seasons: seasonList.map((season) => ({
      ...season,
      episodes: (episodes.data ?? []).filter((e) => e.season_id === season.id),
    })),
  };
}

export async function getBookBySlug(supabase: SupabaseClient, slug: string) {
  const { data, error } = await exec<Book[]>(
    supabase.from("books").select("*, authors(id, name, slug)").eq("slug", slug).limit(1),
  );
  return error ? null : (data?.[0] ?? null);
}

export async function getAuthorBySlug(supabase: SupabaseClient, slug: string) {
  const { data, error } = await exec<Author[]>(
    supabase.from("authors").select("*").eq("slug", slug).limit(1),
  );
  return error ? null : (data?.[0] ?? null);
}

export async function getBooksByAuthor(supabase: SupabaseClient, authorId: string) {
  const { data } = await exec<Book[]>(
    supabase
      .from("books")
      .select("*")
      .eq("author_id", authorId)
      .eq("status", "published")
      .order("title"),
  );
  return data ?? [];
}

// ---------------------------------------------------------------------------
// Pesquisa
// ---------------------------------------------------------------------------

export type SearchTipo = "movies" | "series" | "books";

export type SearchOptions = {
  tipo?: SearchTipo;
  genreSlug?: string;
  page?: number;
};

export type SearchResults = {
  movies: Movie[];
  series: Series[];
  books: Book[];
  hasMore: boolean;
};

export async function searchAll(
  supabase: SupabaseClient,
  query: string,
  options: SearchOptions = {},
): Promise<SearchResults> {
  const q = escapeLikeValue(query);
  const page = Math.max(1, options.page ?? 1);
  const limit = page * SEARCH_PAGE_SIZE;

  if (!q) return { movies: [], series: [], books: [], hasMore: false };

  const want = (tipo: SearchTipo) => !options.tipo || options.tipo === tipo;

  async function section<T>(
    table: "movies" | "series" | "books",
    select: string,
    linkTable: string,
    foreignKey: string,
  ): Promise<Paged<T>> {
    if (!want(table)) return { items: [], hasMore: false };

    let ids: string[] | null = null;
    if (options.genreSlug) {
      ids = await idsForGenre(supabase, linkTable, foreignKey, options.genreSlug);
      if (ids.length === 0) return { items: [], hasMore: false };
    }

    let builder = supabase
      .from(table)
      .select(select)
      .eq("status", "published")
      .or(`title.ilike.%${q}%,synopsis.ilike.%${q}%`);
    if (ids) builder = builder.in("id", ids);

    const rows = await execOrThrow<T[]>(builder.limit(limit + 1));
    return paginate(rows, limit);
  }

  const [movies, series, books] = await Promise.all([
    section<Movie>("movies", "*", "movie_genres", "movie_id"),
    section<Series>("series", "*", "series_genres", "series_id"),
    section<Book>("books", "*, authors(id, name, slug)", "book_genres", "book_id"),
  ]);

  return {
    movies: movies.items,
    series: series.items,
    books: books.items,
    hasMore: movies.hasMore || series.hasMore || books.hasMore,
  };
}

// ---------------------------------------------------------------------------
// Utilizador: favoritos, histórico, leitura, subscrição
// ---------------------------------------------------------------------------

export async function getFavorites(
  supabase: SupabaseClient,
  userId: string,
) {
  const { data } = await exec<
    { target_type: "movie" | "series" | "book"; target_id: string }[]
  >(
    supabase
      .from("favorites")
      .select("target_type, target_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  );
  return data ?? [];
}

export async function isFavorite(
  supabase: SupabaseClient,
  userId: string,
  targetType: "movie" | "series" | "book",
  targetId: string,
) {
  const { data } = await exec<{ target_id: string }[]>(
    supabase
      .from("favorites")
      .select("target_id")
      .eq("user_id", userId)
      .eq("target_type", targetType)
      .eq("target_id", targetId)
      .limit(1),
  );
  return (data ?? []).length > 0;
}

export async function getWatchHistory(supabase: SupabaseClient, userId: string) {
  const { data } = await exec<WatchHistory[]>(
    supabase
      .from("watch_history")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(20),
  );
  return data ?? [];
}

export async function getReadingProgress(supabase: SupabaseClient, userId: string) {
  const { data } = await exec<ReadingProgress[]>(
    supabase
      .from("reading_progress")
      .select("*, books(id, title, slug, cover_path, format, access)")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(20),
  );
  return data ?? [];
}

export async function getActiveSubscription(
  supabase: SupabaseClient,
  userId: string,
) {
  const { data } = await exec<Subscription[]>(
    supabase
      .from("subscriptions")
      .select("*, plans(id, name, price, currency)")
      .eq("user_id", userId)
      .eq("status", "active")
      .gt("expires_at", new Date().toISOString())
      .order("expires_at", { ascending: false })
      .limit(1),
  );
  return data?.[0] ?? null;
}
