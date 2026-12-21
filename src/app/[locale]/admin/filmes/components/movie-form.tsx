"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { AdminMovie } from "@/lib/admin-data";
import type { Genre, MovieKind } from "@/types/database";
import type { MoviePayload } from "@/lib/actions/admin/types";
import { saveMovie } from "@/lib/actions/admin/catalog";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { slugify } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { AdminCard } from "@/components/admin/page-header";
import { Field, Select, ToggleRow } from "@/components/admin/fields";
import { GenreSelect } from "@/components/admin/genre-select";
import { ImageUploadField } from "@/components/admin/image-upload";
import { FileUploadField } from "@/components/admin/file-upload";
import { fileExtension } from "@/components/admin/uploads";

const movieFormSchema = z.object({
  title: z.string().trim().min(1).max(300),
  slug: z.string().max(300),
  kind: z.enum(["film", "documentary", "short"]),
  synopsis: z.string().max(20000),
  releaseYear: z
    .string()
    .refine((v) => v === "" || (/^\d{4}$/.test(v) && +v >= 1900 && +v <= 2100)),
  duration: z.string().refine((v) => v === "" || (/^\d+$/.test(v) && +v >= 1)),
  ageRating: z.string().max(20),
  youtubeUrl: z.string().max(500),
  trailerUrl: z.string().max(500),
  rating: z
    .string()
    .refine((v) => v !== "" && !Number.isNaN(+v) && +v >= 0 && +v <= 10),
  access: z.enum(["free", "premium"]),
  status: z.enum(["published", "draft"]),
  isFeatured: z.boolean(),
  genreIds: z.array(z.string()).max(100),
});

type FormState = {
  title: string;
  slug: string;
  kind: MovieKind;
  synopsis: string;
  releaseYear: string;
  duration: string;
  ageRating: string;
  youtubeUrl: string;
  trailerUrl: string;
  rating: string;
  access: "free" | "premium";
  status: "published" | "draft";
  isFeatured: boolean;
  posterPath: string | null;
  backdropPath: string | null;
  videoPath: string | null;
  genreIds: string[];
};

function initialState(movie: AdminMovie | null, defaultKind?: MovieKind): FormState {
  return {
    title: movie?.title ?? "",
    slug: movie?.slug ?? "",
    kind: movie?.kind ?? defaultKind ?? "film",
    synopsis: movie?.synopsis ?? "",
    releaseYear: movie?.release_year ? String(movie.release_year) : "",
    duration: movie?.duration_minutes ? String(movie.duration_minutes) : "",
    ageRating: movie?.age_rating ?? "",
    youtubeUrl: movie?.youtube_url ?? "",
    trailerUrl: movie?.trailer_url ?? "",
    rating: movie ? String(movie.rating) : "0",
    access: movie?.access ?? "premium",
    status: movie?.status ?? "draft",
    isFeatured: movie?.is_featured ?? false,
    posterPath: movie?.poster_path ?? null,
    backdropPath: movie?.backdrop_path ?? null,
    videoPath: movie?.video_path ?? null,
    genreIds: movie?.movie_genres?.map((g) => g.genre_id) ?? [],
  };
}

export function MovieForm({
  movie,
  genres,
  defaultKind,
}: {
  movie: AdminMovie | null;
  genres: Genre[];
  defaultKind?: MovieKind;
}) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();

  const [form, setForm] = useState<FormState>(() =>
    initialState(movie, defaultKind),
  );
  const [slugEdited, setSlugEdited] = useState(Boolean(movie));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateTitle(value: string) {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: slugEdited ? prev.slug : slugify(value),
    }));
  }

  function mediaSlug() {
    return form.slug.trim() || slugify(form.title) || `filme-${Date.now()}`;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = movieFormSchema.safeParse({
      title: form.title,
      slug: form.slug,
      kind: form.kind,
      synopsis: form.synopsis,
      releaseYear: form.releaseYear,
      duration: form.duration,
      ageRating: form.ageRating,
      youtubeUrl: form.youtubeUrl,
      trailerUrl: form.trailerUrl,
      rating: form.rating,
      access: form.access,
      status: form.status,
      isFeatured: form.isFeatured,
      genreIds: form.genreIds,
    });
    if (!parsed.success) {
      setError(dict.admin.validationError);
      return;
    }

    const payload: MoviePayload = {
      id: movie?.id,
      title: parsed.data.title,
      slug: parsed.data.slug || slugify(parsed.data.title),
      kind: parsed.data.kind,
      synopsis: parsed.data.synopsis.trim() || null,
      release_year: parsed.data.releaseYear ? Number(parsed.data.releaseYear) : null,
      duration_minutes: parsed.data.duration ? Number(parsed.data.duration) : null,
      age_rating: parsed.data.ageRating.trim() || null,
      youtube_url: parsed.data.youtubeUrl.trim() || null,
      trailer_url: parsed.data.trailerUrl.trim() || null,
      rating: Number(parsed.data.rating),
      access: parsed.data.access,
      status: parsed.data.status,
      is_featured: parsed.data.isFeatured,
      poster_path: form.posterPath,
      backdrop_path: form.backdropPath,
      video_path: form.videoPath,
      genre_ids: parsed.data.genreIds,
    };

    setPending(true);
    try {
      const result = await saveMovie(payload);
      if (!result.ok) {
        const message = actionMessage(result, dict);
        setError(message);
        toast.error(message);
        return;
      }
      toast.success(movie ? dict.admin.saveSuccess : dict.admin.createSuccess);
      router.push(localePath(locale, "/admin/filmes"));
      router.refresh();
    } catch {
      setError(dict.admin.errorSave);
      toast.error(dict.admin.errorSave);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <AdminCard className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-white">{dict.admin.titleField}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={dict.admin.titleField} htmlFor="title">
            <Input
              id="title"
              name="title"
              required
              maxLength={300}
              value={form.title}
              onChange={(e) => updateTitle(e.target.value)}
            />
          </Field>
          <Field label={dict.admin.slug} htmlFor="slug">
            <Input
              id="slug"
              name="slug"
              maxLength={300}
              value={form.slug}
              onChange={(e) => {
                setSlugEdited(true);
                update("slug", e.target.value);
              }}
            />
          </Field>
        </div>
        <Field label={dict.admin.synopsis} htmlFor="synopsis">
          <Textarea
            id="synopsis"
            name="synopsis"
            maxLength={20000}
            value={form.synopsis}
            onChange={(e) => update("synopsis", e.target.value)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={dict.common.year} htmlFor="release_year">
            <Input
              id="release_year"
              name="release_year"
              inputMode="numeric"
              maxLength={4}
              placeholder="2024"
              value={form.releaseYear}
              onChange={(e) => update("releaseYear", e.target.value)}
            />
          </Field>
          <Field label={dict.common.duration} htmlFor="duration">
            <Input
              id="duration"
              name="duration"
              inputMode="numeric"
              maxLength={5}
              placeholder="120"
              value={form.duration}
              onChange={(e) => update("duration", e.target.value)}
            />
          </Field>
          <Field label={dict.admin.kind} htmlFor="kind">
            <Select
              id="kind"
              name="kind"
              value={form.kind}
              onChange={(e) => update("kind", e.target.value as MovieKind)}
            >
              <option value="film">{dict.admin.kindFilm}</option>
              <option value="documentary">{dict.admin.kindDocumentary}</option>
              <option value="short">{dict.admin.kindShort}</option>
            </Select>
          </Field>
          <Field label={dict.admin.ageRating} htmlFor="age_rating">
            <Input
              id="age_rating"
              name="age_rating"
              maxLength={20}
              placeholder="PG-13"
              value={form.ageRating}
              onChange={(e) => update("ageRating", e.target.value)}
            />
          </Field>
          <Field label={dict.common.rating} htmlFor="rating" hint="0 – 10">
            <Input
              id="rating"
              name="rating"
              type="number"
              min={0}
              max={10}
              step={0.1}
              required
              value={form.rating}
              onChange={(e) => update("rating", e.target.value)}
            />
          </Field>
          <Field label={dict.admin.youtubeUrl} htmlFor="youtube_url">
            <Input
              id="youtube_url"
              name="youtube_url"
              type="url"
              maxLength={500}
              placeholder="https://youtube.com/watch?v=..."
              value={form.youtubeUrl}
              onChange={(e) => update("youtubeUrl", e.target.value)}
            />
          </Field>
          <Field label={dict.admin.trailerUrl} htmlFor="trailer_url">
            <Input
              id="trailer_url"
              name="trailer_url"
              type="url"
              maxLength={500}
              placeholder="https://youtube.com/watch?v=..."
              value={form.trailerUrl}
              onChange={(e) => update("trailerUrl", e.target.value)}
            />
          </Field>
          <Field label={dict.admin.accessLevel} htmlFor="access">
            <Select
              id="access"
              name="access"
              value={form.access}
              onChange={(e) => update("access", e.target.value as FormState["access"])}
            >
              <option value="free">{dict.common.free}</option>
              <option value="premium">{dict.common.premium}</option>
            </Select>
          </Field>
          <Field label={dict.admin.status} htmlFor="status">
            <Select
              id="status"
              name="status"
              value={form.status}
              onChange={(e) => update("status", e.target.value as FormState["status"])}
            >
              <option value="published">{dict.admin.published}</option>
              <option value="draft">{dict.admin.draft}</option>
            </Select>
          </Field>
        </div>
        <ToggleRow
          label={dict.admin.featured}
          checked={form.isFeatured}
          onChange={(checked) => update("isFeatured", checked)}
        />
      </AdminCard>

      <AdminCard className="flex flex-col gap-5">
        <h2 className="text-base font-semibold text-white">{dict.admin.poster}</h2>
        <div className="grid gap-6 md:grid-cols-2">
          <ImageUploadField
            label={dict.admin.poster}
            value={form.posterPath}
            onChange={(path) => update("posterPath", path)}
            buildPath={() => `movies/${mediaSlug()}-poster.jpg`}
          />
          <ImageUploadField
            label={dict.admin.backdrop}
            value={form.backdropPath}
            onChange={(path) => update("backdropPath", path)}
            buildPath={() => `movies/${mediaSlug()}-backdrop.jpg`}
          />
        </div>
      </AdminCard>

      <AdminCard className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-white">{dict.admin.videoFile}</h2>
        <FileUploadField
          label={dict.admin.videoFile}
          value={form.videoPath}
          onChange={(path) => update("videoPath", path)}
          accept="video/*,.mp4,.webm,.mkv,.mov"
          buttonLabel={dict.admin.videoFileUpload}
          buildPath={(file) =>
            `movies/${mediaSlug()}-video.${fileExtension(file, "mp4")}`
          }
        />
        <p className="text-xs text-mist-500">{dict.admin.videoFileHint}</p>
      </AdminCard>

      <AdminCard className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-white">{dict.common.genres}</h2>
        <GenreSelect
          genres={genres}
          value={form.genreIds}
          onChange={(ids) => update("genreIds", ids)}
        />
      </AdminCard>

      {error && (
        <p role="alert" className="text-sm text-brand-400">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          <Save size={16} aria-hidden="true" />
          {pending ? dict.common.loading : dict.common.save}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(localePath(locale, "/admin/filmes"))}
        >
          {dict.admin.backToList}
        </Button>
      </div>
    </form>
  );
}
