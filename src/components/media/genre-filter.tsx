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
  rating: number | null;
  genreIds: string[];
};

const genreIcons: Record<string, LucideIcon> = {
  acao: Swords,
  animacao: Palette,
  aventura: Compass,
  comedia: Drama,
  documentario: Clapperboard,
  drama: Theater,
  familia: Users,
  "ficcao-cientifica": Atom,
  romance: Heart,
  suspense: Eye,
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
  labels,
}: {
  items: BrowseItem[];
  genres: GenreOption[];
  labels: {
    filterByGenre: string;
    trending: string;
    filter: string;
    emptyTitle: string;
    emptyDescription: string;
  };
}) {
  const [selected, setSelected] = useState<string | null>(null);

  const availableGenres = useMemo(
    () => genres.filter((genre) => items.some((item) => item.genreIds.includes(genre.id))),
    [genres, items],
  );

  const filtered = useMemo(() => {
    const pool = selected
      ? items.filter((item) => item.genreIds.includes(selected))
      : items;
    return [...pool].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  }, [items, selected]);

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
                    "flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
                    active
                      ? "border-white/50 bg-white/10 text-white"
                      : "border-white/15 bg-white/[0.04] text-mist-300 hover:border-white/35 hover:text-white",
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

      <RowSection title={labels.trending}>
        {items.map((item) => (
          <CardSlot key={item.key}>
            <MediaCard
              href={item.href}
              title={item.title}
              subtitle={item.subtitle}
              imageUrl={item.imageUrl}
              rating={item.rating}
            />
          </CardSlot>
        ))}
      </RowSection>

      {filtered.length > 0 ? (
        <RowSection title={labels.filter}>
          {filtered.map((item) => (
            <CardSlot key={`filter-${item.key}`}>
              <MediaCard
                href={item.href}
                title={item.title}
                subtitle={item.subtitle}
                imageUrl={item.imageUrl}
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
