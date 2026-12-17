import type { SupabaseClient } from "@supabase/supabase-js";
import { escapeLikeValue } from "@/lib/format";
import type {
  Author,
  Book,
  Episode,
  Genre,
  Movie,
  MovieKind,
  PaymentProof,
  Plan,
  Profile,
  Season,
  Series,
  Subscription,
} from "@/types/database";

type SupabaseError = { message: string; code?: string } | null;
type QueryResult = PromiseLike<{ data: unknown; error: SupabaseError }>;

async function list<T>(query: QueryResult): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}

async function one<T>(query: QueryResult): Promise<T | null> {
  const { data, error } = await query;
  if (error) {
    if (error.code === "PGRST116") return null;
    throw new Error(error.message);
  }
  if (Array.isArray(data)) return (data[0] as T) ?? null;
  return (data as T | null) ?? null;
}

async function countRows(supabase: SupabaseClient, table: string): Promise<number> {
  const { count, error } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export type AdminStats = {
  profiles: number;
  movies: number;
  series: number;
  books: number;
  authors: number;
  genres: number;
  plans: number;
  pendingPayments: number;
  activeSubscriptions: number;
  pendingSubmissions: number;
};

export type AdminMovie = Movie & { movie_genres: { genre_id: string }[] };
export type AdminSeries = Series & { series_genres: { genre_id: string }[] };
export type AdminBook = Book & { book_genres: { genre_id: string }[] };
export type AdminSeason = Season & { episodes: Episode[] };
export type AdminSubscription = Subscription & {
  profiles: { id: string; display_name: string | null } | null;
};

export type ListOptions = {
  q?: string;
  status?: string;
  kind?: MovieKind;
  limit?: number;
};

const DEFAULT_LIMIT = 200;

// ---------------------------------------------------------------------------
// Estatísticas
// ---------------------------------------------------------------------------

export async function getAdminStats(supabase: SupabaseClient): Promise<AdminStats> {
  const [
    profiles,
    movies,
    series,
    books,
    authors,
    genres,
    plans,
    pendingProofs,
    activeSubs,
    pendingSubs,
  ] = await Promise.all([
    countRows(supabase, "profiles"),
    countRows(supabase, "movies"),
    countRows(supabase, "series"),
    countRows(supabase, "books"),
    countRows(supabase, "authors"),
    countRows(supabase, "genres"),
    countRows(supabase, "plans"),
    list<{ id: string }>(
      supabase
        .from("payment_proofs")
        .select("id")
        .eq("status", "pending")
        .limit(1000),
    ),
    list<{ id: string }>(
      supabase
        .from("subscriptions")
        .select("id")
        .eq("status", "active")
        .gt("expires_at", new Date().toISOString())
        .limit(1000),
    ),
    list<{ id: string }>(
      supabase
        .from("content_submissions")
        .select("id")
        .eq("status", "pending")
        .limit(1000),
    ),
  ]);

  return {
    profiles,
    movies,
    series,
    books,
    authors,
    genres,
    plans,
    pendingPayments: pendingProofs.length,
    activeSubscriptions: activeSubs.length,
    pendingSubmissions: pendingSubs.length,
  };
}

// ---------------------------------------------------------------------------
// Filmes
// ---------------------------------------------------------------------------

export async function listAdminMovies(
  supabase: SupabaseClient,
  options: ListOptions = {},
): Promise<AdminMovie[]> {
  let query = supabase
    .from("movies")
    .select("*, movie_genres(genre_id)")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? DEFAULT_LIMIT);

  if (options.q) query = query.ilike("title", `%${escapeLikeValue(options.q)}%`);
  if (options.status) query = query.eq("status", options.status);
  if (options.kind) query = query.eq("kind", options.kind);

  return list<AdminMovie>(query);
}

export async function getAdminMovie(
  supabase: SupabaseClient,
  id: string,
): Promise<AdminMovie | null> {
  return one<AdminMovie>(
    supabase.from("movies").select("*, movie_genres(genre_id)").eq("id", id).limit(1),
  );
}

// ---------------------------------------------------------------------------
// Séries / temporadas / episódios
// ---------------------------------------------------------------------------

export async function listAdminSeries(
  supabase: SupabaseClient,
  options: ListOptions = {},
): Promise<AdminSeries[]> {
  let query = supabase
    .from("series")
    .select("*, series_genres(genre_id)")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? DEFAULT_LIMIT);

  if (options.q) query = query.ilike("title", `%${escapeLikeValue(options.q)}%`);
  if (options.status) query = query.eq("status", options.status);

  return list<AdminSeries>(query);
}

export async function getAdminSeries(
  supabase: SupabaseClient,
  id: string,
): Promise<AdminSeries | null> {
  return one<AdminSeries>(
    supabase.from("series").select("*, series_genres(genre_id)").eq("id", id).limit(1),
  );
}

export async function getAdminSeriesTree(
  supabase: SupabaseClient,
  seriesId: string,
): Promise<{ series: Series | null; seasons: AdminSeason[] }> {
  const series = await one<Series>(
    supabase.from("series").select("*").eq("id", seriesId).limit(1),
  );

  const seasonRows = await list<Season>(
    supabase
      .from("seasons")
      .select("*")
      .eq("series_id", seriesId)
      .order("number", { ascending: true }),
  );

  const episodes = seasonRows.length
    ? await list<Episode>(
        supabase
          .from("episodes")
          .select("*")
          .in(
            "season_id",
            seasonRows.map((s) => s.id),
          )
          .order("number", { ascending: true }),
      )
    : [];

  return {
    series,
    seasons: seasonRows.map((season) => ({
      ...season,
      episodes: episodes.filter((e) => e.season_id === season.id),
    })),
  };
}

// ---------------------------------------------------------------------------
// Livros
// ---------------------------------------------------------------------------

export async function listAdminBooks(
  supabase: SupabaseClient,
  options: ListOptions = {},
): Promise<AdminBook[]> {
  let query = supabase
    .from("books")
    .select("*, authors(id, name, slug), book_genres(genre_id)")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? DEFAULT_LIMIT);

  if (options.q) query = query.ilike("title", `%${escapeLikeValue(options.q)}%`);
  if (options.status) query = query.eq("status", options.status);

  return list<AdminBook>(query);
}

export async function getAdminBook(
  supabase: SupabaseClient,
  id: string,
): Promise<AdminBook | null> {
  return one<AdminBook>(
    supabase
      .from("books")
      .select("*, authors(id, name, slug), book_genres(genre_id)")
      .eq("id", id)
      .limit(1),
  );
}

// ---------------------------------------------------------------------------
// Autores / géneros
// ---------------------------------------------------------------------------

export async function listAdminAuthors(
  supabase: SupabaseClient,
  options: ListOptions = {},
): Promise<Author[]> {
  let query = supabase
    .from("authors")
    .select("*")
    .order("name", { ascending: true })
    .limit(options.limit ?? DEFAULT_LIMIT);

  if (options.q) query = query.ilike("name", `%${escapeLikeValue(options.q)}%`);

  return list<Author>(query);
}

export async function getAdminAuthor(
  supabase: SupabaseClient,
  id: string,
): Promise<Author | null> {
  return one<Author>(supabase.from("authors").select("*").eq("id", id).limit(1));
}

export async function listAdminGenres(supabase: SupabaseClient): Promise<Genre[]> {
  return list<Genre>(
    supabase.from("genres").select("*").order("name", { ascending: true }),
  );
}

// ---------------------------------------------------------------------------
// Utilizadores
// ---------------------------------------------------------------------------

export async function listAdminProfiles(
  supabase: SupabaseClient,
  options: ListOptions = {},
): Promise<Profile[]> {
  let query = supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? DEFAULT_LIMIT);

  if (options.q) query = query.ilike("display_name", `%${escapeLikeValue(options.q)}%`);

  return list<Profile>(query);
}

export async function listSubscriptionsForUsers(
  supabase: SupabaseClient,
  userIds: string[],
): Promise<AdminSubscription[]> {
  if (!userIds.length) return [];
  return list<AdminSubscription>(
    supabase
      .from("subscriptions")
      .select("*, plans(id, name, price, currency), profiles(id, display_name)")
      .in("user_id", userIds)
      .order("updated_at", { ascending: false })
      .limit(500),
  );
}

// ---------------------------------------------------------------------------
// Pagamentos / subscrições / planos
// ---------------------------------------------------------------------------

export async function listAdminPaymentProofs(
  supabase: SupabaseClient,
  options: ListOptions = {},
): Promise<PaymentProof[]> {
  let query = supabase
    .from("payment_proofs")
    .select("*, plans(name, duration_days), profiles(id, display_name, role)")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? DEFAULT_LIMIT);

  if (options.status) query = query.eq("status", options.status);
  if (options.q) {
    query = query.ilike("profiles.display_name", `%${escapeLikeValue(options.q)}%`);
  }

  return list<PaymentProof>(query);
}

export async function listAdminSubscriptions(
  supabase: SupabaseClient,
  options: ListOptions = {},
): Promise<AdminSubscription[]> {
  let query = supabase
    .from("subscriptions")
    .select("*, plans(id, name, price, currency), profiles(id, display_name)")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? DEFAULT_LIMIT);

  if (options.status) query = query.eq("status", options.status);
  if (options.q) query = query.ilike("profiles.display_name", `%${escapeLikeValue(options.q)}%`);

  return list<AdminSubscription>(query);
}

export async function listAdminPlans(supabase: SupabaseClient): Promise<Plan[]> {
  return list<Plan>(
    supabase.from("plans").select("*").order("sort_order", { ascending: true }),
  );
}

// ---------------------------------------------------------------------------
// Listas rápidas do painel
// ---------------------------------------------------------------------------

export async function getRecentMovies(
  supabase: SupabaseClient,
  limit = 6,
): Promise<Movie[]> {
  return list<Movie>(
    supabase
      .from("movies")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit),
  );
}

export async function getRecentPayments(
  supabase: SupabaseClient,
  limit = 6,
): Promise<PaymentProof[]> {
  return list<PaymentProof>(
    supabase
      .from("payment_proofs")
      .select("*, plans(name, duration_days), profiles(id, display_name, role)")
      .order("created_at", { ascending: false })
      .limit(limit),
  );
}

export async function getRecentSubscriptions(
  supabase: SupabaseClient,
  limit = 6,
): Promise<AdminSubscription[]> {
  return list<AdminSubscription>(
    supabase
      .from("subscriptions")
      .select("*, plans(id, name, price, currency), profiles(id, display_name)")
      .order("created_at", { ascending: false })
      .limit(limit),
  );
}
