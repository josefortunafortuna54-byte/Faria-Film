"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { AdminSeason } from "@/lib/admin-data";
import type { Episode, Series } from "@/types/database";
import type { EpisodePayload, SeasonPayload } from "@/lib/actions/admin/types";
import {
  deleteEpisode,
  deleteSeason,
  saveEpisode,
  saveSeason,
} from "@/lib/actions/admin/catalog";
import { useDict } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { AdminCard } from "@/components/admin/page-header";
import { Field, Select } from "@/components/admin/fields";
import { Table, TH, TD, TR } from "@/components/admin/table";
import { AccessBadge, StatusBadge } from "@/components/admin/badges";
import { ImageUploadField } from "@/components/admin/image-upload";
import { FileUploadField } from "@/components/admin/file-upload";
import { fileExtension } from "@/components/admin/uploads";

const seasonSchema = z.object({
  number: z.string().refine((v) => /^\d+$/.test(v) && +v >= 1 && +v <= 9999),
  title: z.string().max(300),
});

const episodeSchema = z.object({
  number: z.string().refine((v) => /^\d+$/.test(v) && +v >= 1 && +v <= 9999),
  title: z.string().trim().min(1).max(300),
  synopsis: z.string().max(20000),
  duration: z.string().refine((v) => v === "" || (/^\d+$/.test(v) && +v >= 1)),
  youtube: z.string().max(500),
  access: z.enum(["free", "premium"]),
  status: z.enum(["published", "draft"]),
});

type SeasonDraft = {
  id?: string;
  number: string;
  title: string;
};

type EpisodeDraft = {
  seasonId: string;
  id?: string;
  number: string;
  title: string;
  synopsis: string;
  duration: string;
  poster: string | null;
  youtube: string;
  video: string | null;
  access: "free" | "premium";
  status: "published" | "draft";
};

export function SeasonsManager({
  series,
  seasons,
}: {
  series: Series;
  seasons: AdminSeason[];
}) {
  const dict = useDict();
  const router = useRouter();

  const [seasonDraft, setSeasonDraft] = useState<SeasonDraft | null>(null);
  const [episodeDraft, setEpisodeDraft] = useState<EpisodeDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function newSeasonDraft() {
    setError(null);
    setEpisodeDraft(null);
    setSeasonDraft({
      number: String((seasons.at(-1)?.number ?? 0) + 1),
      title: "",
    });
  }

  function editSeasonDraft(season: AdminSeason) {
    setError(null);
    setEpisodeDraft(null);
    setSeasonDraft({
      id: season.id,
      number: String(season.number),
      title: season.title ?? "",
    });
  }

  function newEpisodeDraft(season: AdminSeason) {
    setError(null);
    setSeasonDraft(null);
    setEpisodeDraft({
      seasonId: season.id,
      number: String((season.episodes.at(-1)?.number ?? 0) + 1),
      title: "",
      synopsis: "",
      duration: "",
      poster: null,
      youtube: "",
      video: null,
      access: "premium",
      status: "draft",
    });
  }

  function editEpisodeDraft(season: AdminSeason, episode: Episode) {
    setError(null);
    setSeasonDraft(null);
    setEpisodeDraft({
      seasonId: season.id,
      id: episode.id,
      number: String(episode.number),
      title: episode.title,
      synopsis: episode.synopsis ?? "",
      duration: episode.duration_minutes ? String(episode.duration_minutes) : "",
      poster: episode.poster_path,
      youtube: episode.youtube_url ?? "",
      video: episode.video_path,
      access: episode.access,
      status: episode.status,
    });
  }

  async function onSeasonSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!seasonDraft) return;

    const parsed = seasonSchema.safeParse({
      number: seasonDraft.number,
      title: seasonDraft.title,
    });
    if (!parsed.success) {
      setError(dict.admin.validationError);
      return;
    }

    const payload: SeasonPayload = {
      id: seasonDraft.id,
      series_id: series.id,
      number: Number(parsed.data.number),
      title: parsed.data.title.trim() || null,
    };

    setPending(true);
    try {
      const result = await saveSeason(payload);
      if (!result.ok) {
        const message = actionMessage(result, dict);
        setError(message);
        toast.error(message);
        return;
      }
      toast.success(dict.admin.saveSuccess);
      setSeasonDraft(null);
      router.refresh();
    } catch {
      setError(dict.admin.errorSave);
      toast.error(dict.admin.errorSave);
    } finally {
      setPending(false);
    }
  }

  async function onEpisodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!episodeDraft) return;

    const parsed = episodeSchema.safeParse({
      number: episodeDraft.number,
      title: episodeDraft.title,
      synopsis: episodeDraft.synopsis,
      duration: episodeDraft.duration,
      youtube: episodeDraft.youtube,
      access: episodeDraft.access,
      status: episodeDraft.status,
    });
    if (!parsed.success) {
      setError(dict.admin.validationError);
      return;
    }

    const payload: EpisodePayload = {
      id: episodeDraft.id,
      season_id: episodeDraft.seasonId,
      number: Number(parsed.data.number),
      title: parsed.data.title,
      synopsis: parsed.data.synopsis.trim() || null,
      duration_minutes: parsed.data.duration ? Number(parsed.data.duration) : null,
      poster_path: episodeDraft.poster,
      youtube_url: parsed.data.youtube.trim() || null,
      video_path: episodeDraft.video,
      access: parsed.data.access,
      status: parsed.data.status,
    };

    setPending(true);
    try {
      const result = await saveEpisode(payload);
      if (!result.ok) {
        const message = actionMessage(result, dict);
        setError(message);
        toast.error(message);
        return;
      }
      toast.success(dict.admin.saveSuccess);
      setEpisodeDraft(null);
      router.refresh();
    } catch {
      setError(dict.admin.errorSave);
      toast.error(dict.admin.errorSave);
    } finally {
      setPending(false);
    }
  }

  async function onDeleteSeason(id: string) {
    if (!window.confirm(dict.admin.confirmDelete)) return;
    const result = await deleteSeason(id);
    if (!result.ok) {
      toast.error(actionMessage(result, dict, dict.admin.errorDelete));
      return;
    }
    toast.success(dict.admin.deleteSuccess);
    router.refresh();
  }

  async function onDeleteEpisode(id: string) {
    if (!window.confirm(dict.admin.confirmDelete)) return;
    const result = await deleteEpisode(id);
    if (!result.ok) {
      toast.error(actionMessage(result, dict, dict.admin.errorDelete));
      return;
    }
    toast.success(dict.admin.deleteSuccess);
    router.refresh();
  }

  const accessLabels = { free: dict.common.free, premium: dict.common.premium };
  const statusLabels = { published: dict.admin.published, draft: dict.admin.draft };

  return (
    <div className="flex flex-col gap-6">
      <AdminCard className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">
            {dict.common.seasons} · {series.title}
          </h2>
          <Button type="button" size="sm" onClick={newSeasonDraft}>
            <Plus size={15} aria-hidden="true" />
            {dict.admin.newSeason}
          </Button>
        </div>

        {seasonDraft && (
          <form
            onSubmit={onSeasonSubmit}
            className="flex flex-col gap-4 rounded-xl border border-brand-500/40 bg-ink-800/60 p-4"
          >
            <p className="text-sm font-semibold text-white">
              {seasonDraft.id ? dict.admin.editSeason : dict.admin.newSeason}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={dict.admin.seasonNumber} htmlFor="season_number">
                <Input
                  id="season_number"
                  inputMode="numeric"
                  required
                  value={seasonDraft.number}
                  onChange={(e) =>
                    setSeasonDraft((prev) =>
                      prev ? { ...prev, number: e.target.value } : prev,
                    )
                  }
                />
              </Field>
              <Field label={`${dict.admin.seasonTitle} (${dict.admin.optional})`} htmlFor="season_title">
                <Input
                  id="season_title"
                  maxLength={300}
                  value={seasonDraft.title}
                  onChange={(e) =>
                    setSeasonDraft((prev) =>
                      prev ? { ...prev, title: e.target.value } : prev,
                    )
                  }
                />
              </Field>
            </div>
            <div className="flex gap-3">
              <Button type="submit" size="sm" disabled={pending}>
                <Save size={14} aria-hidden="true" />
                {pending ? dict.common.loading : dict.common.save}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setSeasonDraft(null)}
              >
                <X size={14} aria-hidden="true" />
                {dict.common.cancel}
              </Button>
            </div>
          </form>
        )}
      </AdminCard>

      {seasons.length === 0 && !seasonDraft && (
        <p className="text-sm text-mist-500">{dict.admin.noRecordsDescription}</p>
      )}

      {seasons.map((season) => (
        <AdminCard key={season.id} className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-white">
              {dict.common.season} {season.number}
              {season.title ? (
                <span className="ml-2 font-normal text-mist-400">— {season.title}</span>
              ) : null}
            </h3>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => newEpisodeDraft(season)}
              >
                <Plus size={14} aria-hidden="true" />
                {dict.admin.newEpisode}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => editSeasonDraft(season)}
              >
                <Pencil size={14} aria-hidden="true" />
                {dict.common.edit}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onDeleteSeason(season.id)}
                className="text-brand-400 hover:text-brand-500"
              >
                <Trash2 size={14} aria-hidden="true" />
                {dict.common.delete}
              </Button>
            </div>
          </div>

          {episodeDraft?.seasonId === season.id && (
            <form
              onSubmit={onEpisodeSubmit}
              className="flex flex-col gap-4 rounded-xl border border-brand-500/40 bg-ink-800/60 p-4"
            >
              <p className="text-sm font-semibold text-white">
                {episodeDraft.id ? dict.admin.editEpisode : dict.admin.newEpisode}
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label={dict.admin.episodeNumber} htmlFor="ep_number">
                  <Input
                    id="ep_number"
                    inputMode="numeric"
                    required
                    value={episodeDraft.number}
                    onChange={(e) =>
                      setEpisodeDraft((prev) =>
                        prev ? { ...prev, number: e.target.value } : prev,
                      )
                    }
                  />
                </Field>
                <Field label={dict.admin.titleField} htmlFor="ep_title">
                  <Input
                    id="ep_title"
                    required
                    maxLength={300}
                    value={episodeDraft.title}
                    onChange={(e) =>
                      setEpisodeDraft((prev) =>
                        prev ? { ...prev, title: e.target.value } : prev,
                      )
                    }
                  />
                </Field>
                <Field label={dict.common.duration} htmlFor="ep_duration">
                  <Input
                    id="ep_duration"
                    inputMode="numeric"
                    maxLength={5}
                    value={episodeDraft.duration}
                    onChange={(e) =>
                      setEpisodeDraft((prev) =>
                        prev ? { ...prev, duration: e.target.value } : prev,
                      )
                    }
                  />
                </Field>
                <Field label={dict.admin.youtubeUrl} htmlFor="ep_youtube">
                  <Input
                    id="ep_youtube"
                    type="url"
                    maxLength={500}
                    value={episodeDraft.youtube}
                    onChange={(e) =>
                      setEpisodeDraft((prev) =>
                        prev ? { ...prev, youtube: e.target.value } : prev,
                      )
                    }
                  />
                </Field>
                <Field label={dict.admin.accessLevel} htmlFor="ep_access">
                  <Select
                    id="ep_access"
                    value={episodeDraft.access}
                    onChange={(e) =>
                      setEpisodeDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              access: e.target.value as EpisodeDraft["access"],
                            }
                          : prev,
                      )
                    }
                  >
                    <option value="free">{dict.common.free}</option>
                    <option value="premium">{dict.common.premium}</option>
                  </Select>
                </Field>
                <Field label={dict.admin.status} htmlFor="ep_status">
                  <Select
                    id="ep_status"
                    value={episodeDraft.status}
                    onChange={(e) =>
                      setEpisodeDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              status: e.target.value as EpisodeDraft["status"],
                            }
                          : prev,
                      )
                    }
                  >
                    <option value="published">{dict.admin.published}</option>
                    <option value="draft">{dict.admin.draft}</option>
                  </Select>
                </Field>
              </div>
              <Field label={dict.admin.synopsis} htmlFor="ep_synopsis">
                <Textarea
                  id="ep_synopsis"
                  maxLength={20000}
                  value={episodeDraft.synopsis}
                  onChange={(e) =>
                    setEpisodeDraft((prev) =>
                      prev ? { ...prev, synopsis: e.target.value } : prev,
                    )
                  }
                />
              </Field>
              <ImageUploadField
                label={dict.admin.poster}
                value={episodeDraft.poster}
                onChange={(path) =>
                  setEpisodeDraft((prev) => (prev ? { ...prev, poster: path } : prev))
                }
                buildPath={() =>
                  `series/${series.slug}-s${season.number}-e${episodeDraft?.number || 1}.jpg`
                }
              />
              <FileUploadField
                label={dict.admin.videoFile}
                value={episodeDraft.video}
                onChange={(path) =>
                  setEpisodeDraft((prev) => (prev ? { ...prev, video: path } : prev))
                }
                accept="video/*,.mp4,.webm,.mkv,.mov"
                buttonLabel={dict.admin.videoFileUpload}
                buildPath={(file) =>
                  `series/${series.slug}-s${season.number}-e${episodeDraft?.number || 1}.${fileExtension(file, "mp4")}`
                }
              />
              <p className="text-xs text-mist-500">{dict.admin.videoFileHint}</p>
              <div className="flex gap-3">
                <Button type="submit" size="sm" disabled={pending}>
                  <Save size={14} aria-hidden="true" />
                  {pending ? dict.common.loading : dict.common.save}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setEpisodeDraft(null)}
                >
                  <X size={14} aria-hidden="true" />
                  {dict.common.cancel}
                </Button>
              </div>
            </form>
          )}

          {season.episodes.length === 0 ? (
            <p className="text-sm text-mist-500">{dict.admin.noRecordsDescription}</p>
          ) : (
            <Table>
              <thead>
                <tr>
                  <TH>{dict.admin.episodeNumber}</TH>
                  <TH>{dict.admin.titleField}</TH>
                  <TH>{dict.common.duration}</TH>
                  <TH>{dict.admin.accessLevel}</TH>
                  <TH>{dict.admin.status}</TH>
                  <TH className="text-right">{dict.admin.action}</TH>
                </tr>
              </thead>
              <tbody>
                {season.episodes.map((episode) => (
                  <TR key={episode.id}>
                    <TD>{episode.number}</TD>
                    <TD>
                      <span className="block max-w-56 truncate font-semibold text-white">
                        {episode.title}
                      </span>
                    </TD>
                    <TD>{episode.duration_minutes ? `${episode.duration_minutes} min` : "—"}</TD>
                    <TD>
                      <AccessBadge access={episode.access} labels={accessLabels} />
                    </TD>
                    <TD>
                      <StatusBadge status={episode.status} labels={statusLabels} />
                    </TD>
                    <TD>
                      <span className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          aria-label={dict.common.edit}
                          onClick={() => editEpisodeDraft(season, episode)}
                          className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-white/30 hover:text-white"
                        >
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={dict.common.delete}
                          onClick={() => onDeleteEpisode(episode.id)}
                          className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-brand-500/50 hover:text-brand-400"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </span>
                    </TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          )}
        </AdminCard>
      ))}

      {error && (
        <p role="alert" className="text-sm text-brand-400">
          {error}
        </p>
      )}
    </div>
  );
}
