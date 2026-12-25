"use client";

import { useMemo, useState } from "react";
import {
  Atom,
  Baby,
  ChevronDown,
  Clapperboard,
  Church,
  Compass,
  Drama,
  Eye,
  Film,
  Ghost,
  Heart,
  Palette,
  Smile,
  Swords,
  Theater,
  Users,
  type LucideIcon,
} from "lucide-react";
import { CardSlot, RowSection } from "./row";
import { MediaCard } from "./media-card";
import { EmptyState } from "@/components/ui/state";
import { cn } from "@/lib/utils";

export type GenreOption = {
  id: string;
  name: string;
  slug: string;
};

export type BrowseItem = {
  key: string;
  href: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  previewUrl?: string | null;
  rating: number | null;
  genreIds: string[];
};

const genreIcons: Record<string, LucideIcon> = {
  acao: Swords,
  animacao: Palette,
  aventura: Compass,
  comedia: Smile,
  documentario: Clapperboard,
  drama: Drama,
  familia: Users,
  "ficcao-cientifica": Atom,
  romance: Heart,
  suspense: Eye,
  teatro: Theater,
  terror: Ghost,
  religioso: Church,
  infantil: Baby,
};

function iconFor(slug: string): LucideIcon {
  return genreIcons[slug] ?? Film;
}

export function BrowseSections({
  items,
  genres,
  seeAllHref,
  labels,
}: {
  items: BrowseItem[];
  genres: GenreOption[];
  seeAllHref?: string;
  labels: {
    filterByGenre: string;
    trending: string;
    top10: string;
    seeAll: string;
    emptyTitle: string;
    emptyDescription: string;
  };
}) {
  const [selected, setSelected] = useState<string | null>(null);

  const availableGenres = useMemo(
    () => genres.filter((genre) => items.some((item) => item.genreIds.includes(genre.id))),
    [genres, items],
  );

  const ranked = selected === null;

  const list = useMemo(() => {
    const pool = selected
      ? items.filter((item) => item.genreIds.includes(selected))
      : items;
    return [...pool].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  }, [items, selected]);

  const selectedGenre = selected
    ? availableGenres.find((genre) => genre.id === selected)
    : undefined;

  const title = ranked
    ? labels.top10
    : (selectedGenre?.name ?? labels.trending);

  const visible = ranked ? list.slice(0, 10) : list;

  if (items.length === 0) return null;

  return (
    <div className="flex flex-col gap-8">
      {availableGenres.length > 0 && (
        <div
          role="group"
          aria-label={labels.filterByGenre}
          className="no-scrollbar -mx-4 flex items-center gap-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0"
        >
          <span className="flex shrink-0 items-center gap-1 text-sm font-semibold leading-tight text-mist-300">
            {labels.filterByGenre}
            <ChevronDown size={14} aria-hidden="true" />
          </span>
          <div className="flex shrink-0 items-center gap-2.5">
            {availableGenres.map((genre) => {
              const Icon = iconFor(genre.slug);
              const active = genre.id === selected;
              return (
                <button
                  key={genre.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelected(active ? null : genre.id)}
                  className={cn(
                    "flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-all duration-300",
                    active
                      ? "border-brand-400/70 bg-brand-500/15 text-white shadow-[0_0_24px_-6px_rgba(244,63,77,0.75)]"
                      : "border-white/15 bg-white/[0.04] text-mist-300 hover:-translate-y-0.5 hover:border-white/35 hover:text-white",
                  )}
                >
                  <Icon size={15} aria-hidden="true" />
                  {genre.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {list.length > 0 ? (
        <RowSection
          title={title}
          kicker={labels.trending}
          href={ranked ? seeAllHref : undefined}
          linkLabel={ranked ? labels.seeAll : undefined}
        >
          {visible.map((item) => (
            <CardSlot key={item.key}>
              <MediaCard
                href={item.href}
                title={item.title}
                subtitle={item.subtitle}
                imageUrl={item.imageUrl}
                previewUrl={item.previewUrl ?? null}
                rating={item.rating}
              />
            </CardSlot>
          ))}
        </RowSection>
      ) : (
        <EmptyState
          title={labels.emptyTitle}
          description={labels.emptyDescription}
        />
      )}
    </div>
  );
}
