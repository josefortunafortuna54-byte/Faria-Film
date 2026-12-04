import Link from "next/link";
import { Sparkles, Crown, Film } from "lucide-react";
import { Hero, type HeroItem } from "@/components/media/hero";
import { CardSlot, Row, SectionHeader } from "@/components/media/row";
import { MediaCard } from "@/components/media/media-card";
import { ContinueWatching } from "@/components/media/continue-watching";
import { EmptyState } from "@/components/ui/state";
import { localePath } from "@/i18n/paths";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { publicCoverUrl } from "@/lib/storage";
import {
  getFeaturedTitles,
  getLatestBooks,
  getLatestMovies,
  getLatestSeries,
  getReadingProgress,
} from "@/lib/queries";
import { getWatchHistoryResolved } from "@/lib/streaming-data";
import { formatMinutes } from "@/lib/format";
import { notFound } from "next/navigation";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const href = (path: string) => localePath(locale, path);

  let featured: HeroItem[] = [];
  let movies: Awaited<ReturnType<typeof getLatestMovies>> = [];
  let series: Awaited<ReturnType<typeof getLatestSeries>> = [];
  let books: Awaited<ReturnType<typeof getLatestBooks>> = [];
  let continueItems: {
    id: string;
    title: string;
    subtitle: string;
    imageUrl: string | null;
    progress: number;
    href: string;
  }[] = [];
  let hasUser = false;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    hasUser = Boolean(user);

    const [featuredData, moviesData, seriesData, booksData, history, reading] =
      await Promise.all([
        getFeaturedTitles(supabase),
        getLatestMovies(supabase, 12),
        getLatestSeries(supabase, 12),
        getLatestBooks(supabase, 12),
        user
          ? getWatchHistoryResolved(supabase, user.id, locale)
          : Promise.resolve([]),
        user ? getReadingProgress(supabase, user.id) : Promise.resolve([]),
      ]);

    featured = featuredData.map((item) => ({
      id: `${item.kind}-${item.id}`,
      title: item.title,
      description: item.synopsis,
      imageUrl: publicCoverUrl(item.backdrop_path ?? item.poster_path),
      href: href(item.kind === "movie" ? `/filmes/${item.slug}` : `/series/${item.slug}`),
      meta: [
        item.release_year ? String(item.release_year) : "",
        "duration_minutes" in item && item.duration_minutes
          ? formatMinutes(item.duration_minutes)
          : "",
        item.age_rating ?? "",
      ].filter(Boolean),
      access: item.access,
      watchLabel: dict.home.watchNow,
      infoLabel: dict.home.moreInfo,
    }));

    movies = moviesData;
    series = seriesData;
    books = booksData;

    continueItems = [
      ...history.slice(0, 3).map((item) => {
        const durationLabel = formatMinutes(
          Math.round(item.durationSeconds / 60),
        );
        const subtitle =
          item.kind === "episode"
            ? [
                item.seasonNumber !== null
                  ? `${dict.common.season} ${item.seasonNumber}`
                  : "",
                item.episodeNumber !== null
                  ? `${dict.common.episode} ${item.episodeNumber}`
                  : "",
                durationLabel,
              ]
                .filter(Boolean)
                .join(" · ")
            : durationLabel;

        return {
          id: item.id,
          title: item.title,
          subtitle,
          imageUrl: publicCoverUrl(item.imagePath),
          progress:
            item.durationSeconds > 0
              ? (item.progressSeconds / item.durationSeconds) * 100
              : 0,
          href: item.href,
        };
      }),
      ...reading
        .filter((r) => r.books)
        .slice(0, 3)
        .map((r) => ({
          id: r.id,
          title: r.books!.title,
          subtitle: `${dict.books.progress}: ${Math.round(r.progress)}%`,
          imageUrl: publicCoverUrl(r.books!.cover_path),
          progress: r.progress,
          href: href(`/livros/${r.books!.slug}/ler`),
        })),
    ].slice(0, 3);
  } catch {
    // Sem Supabase configurado ou erro de rede — estados vazios são mostrados.
  }

  const trending = [
    ...movies.map((m) => ({ item: m, kind: "movie" as const })),
    ...series.map((s) => ({ item: s, kind: "series" as const })),
  ].sort((a, b) => b.item.created_at.localeCompare(a.item.created_at));

  return (
    <div className="pb-8">
      {featured.length > 0 ? (
        <Hero items={featured} />
      ) : (
        <WelcomeHero dict={dict} href={href} />
      )}

      <div className="mx-auto flex max-w-[1600px] flex-col gap-12 px-4 pt-10 md:px-8 md:pt-12">
        <ContinueWatching
          items={continueItems}
          title={
            continueItems.some((i) => i.title && i.href !== "#")
              ? dict.home.continueWatching
              : dict.home.continueReading
          }
          seeAllLabel={dict.home.seeAll}
          href={href(hasUser ? "/historico" : "/entrar")}
        />

        {trending.length > 0 && (
          <section aria-label={dict.home.featured}>
            <SectionHeader
              title={dict.home.featured}
              href={href("/filmes")}
              linkLabel={dict.common.seeMore}
            />
            <Row label={dict.home.featured}>
              {trending.map(({ item, kind }) => (
                <CardSlot key={`${kind}-${item.id}`}>
                  <MediaCard
                    href={href(
                      kind === "movie" ? `/filmes/${item.slug}` : `/series/${item.slug}`,
                    )}
                    title={item.title}
                    subtitle={
                      "release_year" in item && item.release_year
                        ? String(item.release_year)
                        : null
                    }
                    imageUrl={publicCoverUrl(item.poster_path)}
                    access={item.access}
                    rating={item.rating}
                  />
                </CardSlot>
              ))}
            </Row>
          </section>
        )}

        <section aria-label={dict.home.digitalLibrary}>
          <SectionHeader
            title={dict.home.digitalLibrary}
            href={href("/livros")}
            linkLabel={dict.home.exploreBooks}
          />
          {books.length > 0 ? (
            <Row label={dict.home.digitalLibrary}>
              {books.map((book) => (
                <CardSlot key={book.id}>
                  <MediaCard
                    href={href(`/livros/${book.slug}`)}
                    title={book.title}
                    subtitle={book.authors?.name ?? null}
                    imageUrl={publicCoverUrl(book.cover_path)}
                    access={book.access}
                    rating={book.rating}
                  />
                </CardSlot>
              ))}
            </Row>
          ) : (
            <EmptyState
              title={dict.common.empty}
              description={dict.common.emptyDescription}
              icon={<Sparkles size={26} aria-hidden="true" />}
            />
          )}
        </section>

        {trending.length > 0 && (
          <section aria-label={dict.home.recommended}>
            <SectionHeader
              title={dict.home.recommended}
              href={href("/series")}
              linkLabel={dict.common.seeMore}
            />
            <Row label={dict.home.recommended}>
              {trending.map(({ item, kind }) => (
                <CardSlot key={`rec-${kind}-${item.id}`}>
                  <MediaCard
                    href={href(
                      kind === "movie" ? `/filmes/${item.slug}` : `/series/${item.slug}`,
                    )}
                    title={item.title}
                    subtitle={item.age_rating ?? null}
                    imageUrl={publicCoverUrl(item.backdrop_path ?? item.poster_path)}
                    access={item.access}
                    rating={item.rating}
                    aspect="landscape"
                  />
                </CardSlot>
              ))}
            </Row>
          </section>
        )}

        {trending.length === 0 && books.length === 0 && (
          <EmptyState
            title={dict.common.empty}
            description={dict.common.emptyDescription}
            icon={<Film size={26} aria-hidden="true" />}
            action={
              <Link
                href={href("/premium")}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-6 text-sm font-bold text-white transition hover:bg-brand-600"
              >
                <Crown size={16} aria-hidden="true" />
                {dict.nav.premium}
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}

function WelcomeHero({
  dict,
  href,
}: {
  dict: Dictionary;
  href: (path: string) => string;
}) {
  return (
    <section className="relative isolate overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(30,58,120,0.55),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(225,29,46,0.18),transparent_50%),linear-gradient(180deg,#0a0f1e,#05070f)]" />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(1.5px 1.5px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 60% 70%, #fff, transparent), radial-gradient(1.5px 1.5px at 80% 20%, #fff, transparent), radial-gradient(1px 1px at 40% 80%, #fff, transparent), radial-gradient(1px 1px at 90% 55%, #fff, transparent)",
          backgroundSize: "100% 100%",
        }}
        aria-hidden="true"
      />
      <div className="relative mx-auto flex min-h-[60vh] max-w-[1600px] flex-col justify-center px-4 py-20 md:px-8">
        <div className="max-w-2xl animate-fade-in-up">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-mist-300">
            <Sparkles size={14} aria-hidden="true" />
            Luar Company
          </p>
          <h1 className="text-4xl font-black leading-[1.05] tracking-tight text-white md:text-6xl">
            {dict.footer.tagline}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-mist-300">
            {dict.meta.description}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={href("/filmes")}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-500 px-7 text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgba(225,29,46,0.8)] transition hover:bg-brand-600"
            >
              <Film size={17} aria-hidden="true" />
              {dict.nav.movies}
            </Link>
            <Link
              href={href("/premium")}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-black/20 px-6 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/10"
            >
              <Crown size={17} aria-hidden="true" />
              {dict.premium.subtitle}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
