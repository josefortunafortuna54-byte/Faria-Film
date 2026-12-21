"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { AdminSeries } from "@/lib/admin-data";
import type { Genre } from "@/types/database";
import type { SeriesPayload } from "@/lib/actions/admin/types";
import { saveSeries } from "@/lib/actions/admin/catalog";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { slugify } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { AdminCard } from "@/components/admin/page-header";
import { Field, Select, ToggleRow } from "@/components/admin/fields";
import { GenreSelect } from "@/components/admin/genre-select";
import { ImageUploadField } from "@/components/admin/image-upload";

const seriesFormSchema = z.object({
  title: z.string().trim().min(1).max(300),
  slug: z.string().max(300),
  synopsis: z.string().max(20000),
  releaseYear: z
    .string()
    .refine((v) => v === "" || (/^\d{4}$/.test(v) && +v >= 1900 && +v <= 2100)),
  ageRating: z.string().max(20),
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
  synopsis: string;
  releaseYear: string;
  ageRating: string;
  trailerUrl: string;
  rating: string;
  access: "free" | "premium";
  status: "published" | "draft";
  isFeatured: boolean;
  posterPath: string | null;
  backdropPath: string | null;
  genreIds: string[];
};

function initialState(series: AdminSeries | null): FormState {
  return {
    title: series?.title ?? "",
    slug: series?.slug ?? "",
    synopsis: series?.synopsis ?? "",
    releaseYear: series?.release_year ? String(series.release_year) : "",
    ageRating: series?.age_rating ?? "",
    trailerUrl: series?.trailer_url ?? "",
    rating: series ? String(series.rating) : "0",
    access: series?.access ?? "premium",
    status: series?.status ?? "draft",
    isFeatured: series?.is_featured ?? false,
    posterPath: series?.poster_path ?? null,
    backdropPath: series?.backdrop_path ?? null,
    genreIds: series?.series_genres?.map((g) => g.genre_id) ?? [],
  };
}

export function SeriesForm({
  series,
  genres,
}: {
  series: AdminSeries | null;
  genres: Genre[];
}) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();

  const [form, setForm] = useState<FormState>(() => initialState(series));
  const [slugEdited, setSlugEdited] = useState(Boolean(series));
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
    return form.slug.trim() || slugify(form.title) || `serie-${Date.now()}`;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = seriesFormSchema.safeParse({
      title: form.title,
      slug: form.slug,
      synopsis: form.synopsis,
      releaseYear: form.releaseYear,
      ageRating: form.ageRating,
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

    const payload: SeriesPayload = {
      id: series?.id,
      title: parsed.data.title,
      slug: parsed.data.slug || slugify(parsed.data.title),
      synopsis: parsed.data.synopsis.trim() || null,
      release_year: parsed.data.releaseYear ? Number(parsed.data.releaseYear) : null,
      age_rating: parsed.data.ageRating.trim() || null,
      trailer_url: parsed.data.trailerUrl.trim() || null,
      rating: Number(parsed.data.rating),
      access: parsed.data.access,
      status: parsed.data.status,
      is_featured: parsed.data.isFeatured,
      poster_path: form.posterPath,
      backdrop_path: form.backdropPath,
      genre_ids: parsed.data.genreIds,
    };

    setPending(true);
    try {
      const result = await saveSeries(payload);
      if (!result.ok) {
        const message = actionMessage(result, dict);
        setError(message);
        toast.error(message);
        return;
      }
      toast.success(series ? dict.admin.saveSuccess : dict.admin.createSuccess);
      router.push(localePath(locale, "/admin/series"));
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
          <Field label={dict.admin.ageRating} htmlFor="age_rating">
            <Input
              id="age_rating"
              name="age_rating"
              maxLength={20}
              placeholder="TV-14"
              value={form.ageRating}
              onChange={(e) => update("ageRating", e.target.value)}
            />
          </Field>
          <Field label={dict.admin.trailerUrl} htmlFor="trailer_url">
            <Input
              id="trailer_url"
              name="trailer_url"
              type="url"
              maxLength={500}
              placeholder="https://www.youtube.com/watch?v=..."
              value={form.trailerUrl}
              onChange={(e) => update("trailerUrl", e.target.value)}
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
            buildPath={() => `series/${mediaSlug()}-poster.jpg`}
          />
          <ImageUploadField
            label={dict.admin.backdrop}
            value={form.backdropPath}
            onChange={(path) => update("backdropPath", path)}
            buildPath={() => `series/${mediaSlug()}-backdrop.jpg`}
          />
        </div>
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
          onClick={() => router.push(localePath(locale, "/admin/series"))}
        >
          {dict.admin.backToList}
        </Button>
      </div>
    </form>
  );
}
