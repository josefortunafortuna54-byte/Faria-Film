import type { SupabaseClient } from "@supabase/supabase-js";
import { escapeLikeValue } from "@/lib/format";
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
    limit?: number;
  } = {},
) {
  let builder = supabase
    .from("movies")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? 48);

  if (options.kind) builder = builder.eq("kind", options.kind);

  const query = options.query ? escapeLikeValue(options.query) : "";
  if (query) builder = builder.ilike("title", `%${query}%`);

  const { data } = await exec<Movie[]>(builder);
  let movies = data ?? [];

  if (options.genreSlug) {
    const { data: links } = await exec<{ movie_id: string }[]>(
      supabase
        .from("movie_genres")
        .select("movie_id, genres!inner(slug)")
        .eq("genres.slug", options.genreSlug),
    );
    const ids = new Set((links ?? []).map((l) => l.movie_id));
    movies = movies.filter((m) => ids.has(m.id));
  }

  return movies;
}

export async function listSeries(
  supabase: SupabaseClient,
  options: { genreSlug?: string; query?: string; limit?: number } = {},
) {
  let builder = supabase
    .from("series")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? 48);

  const query = options.query ? escapeLikeValue(options.query) : "";
  if (query) builder = builder.ilike("title", `%${query}%`);

  const { data } = await exec<Series[]>(builder);
  let series = data ?? [];

  if (options.genreSlug) {
    const { data: links } = await exec<{ series_id: string }[]>(
      supabase
        .from("series_genres")
        .select("series_id, genres!inner(slug)")
        .eq("genres.slug", options.genreSlug),
    );
    const ids = new Set((links ?? []).map((l) => l.series_id));
    series = series.filter((s) => ids.has(s.id));
  }

  return series;
}

export async function listBooks(
  supabase: SupabaseClient,
  options: { genreSlug?: string; query?: string; limit?: number } = {},
) {
  let builder = supabase
    .from("books")
    .select("*, authors(id, name, slug)")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? 48);

  const query = options.query ? escapeLikeValue(options.query) : "";
  if (query) builder = builder.ilike("title", `%${query}%`);

  const { data } = await exec<Book[]>(builder);
  let books = data ?? [];

  if (options.genreSlug) {
    const { data: links } = await exec<{ book_id: string }[]>(
      supabase
        .from("book_genres")
        .select("book_id, genres!inner(slug)")
        .eq("genres.slug", options.genreSlug),
    );
    const ids = new Set((links ?? []).map((l) => l.book_id));
    books = books.filter((b) => ids.has(b.id));
  }

  return books;
}

export async function getGenres(supabase: SupabaseClient) {
  const { data } = await exec<Genre[]>(
    supabase.from("genres").select("*").order("name"),
  );
  return data ?? [];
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

export async function searchAll(supabase: SupabaseClient, query: string) {
  const q = escapeLikeValue(query);
  if (!q) return { movies: [] as Movie[], series: [] as Series[], books: [] as Book[] };

  const [movies, series, books] = await Promise.all([
    exec<Movie[]>(
      supabase
        .from("movies")
        .select("*")
        .eq("status", "published")
        .or(`title.ilike.%${q}%,synopsis.ilike.%${q}%`)
        .limit(24),
    ),
    exec<Series[]>(
      supabase
        .from("series")
        .select("*")
        .eq("status", "published")
        .or(`title.ilike.%${q}%,synopsis.ilike.%${q}%`)
        .limit(24),
    ),
    exec<Book[]>(
      supabase
        .from("books")
        .select("*, authors(id, name, slug)")
        .eq("status", "published")
        .or(`title.ilike.%${q}%,synopsis.ilike.%${q}%`)
        .limit(24),
    ),
  ]);

  return {
    movies: movies.data ?? [],
    series: series.data ?? [],
    books: books.data ?? [],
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
