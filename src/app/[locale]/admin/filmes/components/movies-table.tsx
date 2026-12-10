"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { AdminMovie } from "@/lib/admin-data";
import type { MovieKind } from "@/types/database";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { deleteMovie } from "@/lib/actions/admin/catalog";
import { publicCoverUrl } from "@/lib/storage";
import { Table, TH, TD, TR } from "@/components/admin/table";
import {
  AccessBadge,
  FeaturedBadge,
  MovieKindBadge,
  StatusBadge,
} from "@/components/admin/badges";
import { EmptyState } from "@/components/ui/state";

export function MoviesTable({
  movies,
  kind,
}: {
  movies: AdminMovie[];
  kind?: MovieKind;
}) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();

  const kindLabels = {
    film: dict.admin.kindFilm,
    documentary: dict.admin.kindDocumentary,
    short: dict.admin.kindShort,
  };

  async function onDelete(id: string) {
    if (!window.confirm(dict.admin.confirmDelete)) return;
    const result = await deleteMovie(id);
    if (!result.ok) {
      toast.error(actionMessage(result, dict, dict.admin.errorDelete));
      return;
    }
    toast.success(dict.admin.deleteSuccess);
    router.refresh();
  }

  if (movies.length === 0) {
    return (
      <EmptyState
        title={dict.admin.noRecords}
        description={dict.admin.noRecordsDescription}
        action={
          <Link
            href={localePath(
              locale,
              `/admin/filmes/novo?tipo=${kind ?? "film"}`,
            )}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
          >
            <Plus size={15} aria-hidden="true" />
            {dict.admin.newMovie}
          </Link>
        }
      />
    );
  }

  return (
    <Table>
      <thead>
        <tr>
          <TH>{dict.admin.poster}</TH>
          <TH>{dict.admin.titleField}</TH>
          <TH>{dict.admin.kind}</TH>
          <TH>{dict.common.year}</TH>
          <TH>{dict.admin.accessLevel}</TH>
          <TH>{dict.admin.status}</TH>
          <TH>{dict.admin.featured}</TH>
          <TH className="text-right">{dict.admin.action}</TH>
        </tr>
      </thead>
      <tbody>
        {movies.map((movie) => {
          const poster = publicCoverUrl(movie.poster_path);
          return (
            <TR key={movie.id}>
              <TD>
                <span className="block size-12 overflow-hidden rounded-lg bg-ink-700">
                  {poster && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={poster} alt="" className="size-full object-cover" />
                  )}
                </span>
              </TD>
              <TD>
                <span className="block max-w-56 truncate font-semibold text-white">
                  {movie.title}
                </span>
                <span className="block max-w-56 truncate text-xs text-mist-500">
                  /{movie.slug}
                </span>
              </TD>
              <TD>
                <MovieKindBadge kind={movie.kind} labels={kindLabels} />
              </TD>
              <TD>{movie.release_year ?? "—"}</TD>
              <TD>
                <AccessBadge
                  access={movie.access}
                  labels={{ free: dict.common.free, premium: dict.common.premium }}
                />
              </TD>
              <TD>
                <StatusBadge
                  status={movie.status}
                  labels={{ published: dict.admin.published, draft: dict.admin.draft }}
                />
              </TD>
              <TD>
                <FeaturedBadge featured={movie.is_featured} label={dict.admin.featured} />
              </TD>
              <TD>
                <span className="flex items-center justify-end gap-2">
                  <Link
                    href={localePath(locale, `/admin/filmes/${movie.id}`)}
                    aria-label={dict.common.edit}
                    className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-white/30 hover:text-white"
                  >
                    <Pencil size={15} aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    aria-label={dict.common.delete}
                    onClick={() => onDelete(movie.id)}
                    className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-brand-500/50 hover:text-brand-400"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </span>
              </TD>
            </TR>
          );
        })}
      </tbody>
    </Table>
  );
}
