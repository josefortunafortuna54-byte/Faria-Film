"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { AdminBook } from "@/lib/admin-data";
import type { Author, Genre } from "@/types/database";
import type { BookPayload } from "@/lib/actions/admin/types";
import { saveBook } from "@/lib/actions/admin/catalog";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { fileExtension } from "@/components/admin/uploads";
import { slugify } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { AdminCard } from "@/components/admin/page-header";
import { Field, Select, ToggleRow } from "@/components/admin/fields";
import { GenreSelect } from "@/components/admin/genre-select";
import { ImageUploadField } from "@/components/admin/image-upload";
import { FileUploadField } from "@/components/admin/file-upload";

const bookFormSchema = z.object({
  title: z.string().trim().min(1).max(300),
  slug: z.string().max(300),
  synopsis: z.string().max(20000),
  authorId: z.string(),
  format: z.enum(["pdf", "epub"]),
  pages: z.string().refine((v) => v === "" || (/^\d+$/.test(v) && +v >= 1)),
  language: z.string().max(20),
  publisher: z.string().max(300),
  publishedAt: z
    .string()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v)),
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
  authorId: string;
  coverPath: string | null;
  filePath: string | null;
  format: "pdf" | "epub";
  pages: string;
  language: string;
  publisher: string;
  publishedAt: string;
  rating: string;
  access: "free" | "premium";
  status: "published" | "draft";
  isFeatured: boolean;
  genreIds: string[];
};

function initialState(book: AdminBook | null): FormState {
  return {
    title: book?.title ?? "",
    slug: book?.slug ?? "",
    synopsis: book?.synopsis ?? "",
    authorId: book?.author_id ?? "",
    coverPath: book?.cover_path ?? null,
    filePath: book?.file_path ?? null,
    format: book?.format ?? "pdf",
    pages: book?.pages ? String(book.pages) : "",
    language: book?.language ?? "",
    publisher: book?.publisher ?? "",
    publishedAt: book?.published_at ?? "",
    rating: book ? String(book.rating) : "0",
    access: book?.access ?? "free",
    status: book?.status ?? "draft",
    isFeatured: book?.is_featured ?? false,
    genreIds: book ? book.book_genres.map((g) => g.genre_id) : [],
  };
}

export function BookForm({
  book,
  authors,
  genres,
}: {
  book: AdminBook | null;
  authors: Author[];
  genres: Genre[];
}) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();

  const [form, setForm] = useState<FormState>(() => initialState(book));
  const [slugEdited, setSlugEdited] = useState(Boolean(book));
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
    return form.slug.trim() || slugify(form.title) || `livro-${Date.now()}`;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = bookFormSchema.safeParse({
      title: form.title,
      slug: form.slug,
      synopsis: form.synopsis,
      authorId: form.authorId,
      format: form.format,
      pages: form.pages,
      language: form.language,
      publisher: form.publisher,
      publishedAt: form.publishedAt,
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

    const payload: BookPayload = {
      id: book?.id,
      title: parsed.data.title,
      slug: parsed.data.slug || slugify(parsed.data.title),
      synopsis: parsed.data.synopsis.trim() || null,
      author_id: parsed.data.authorId || null,
      cover_path: form.coverPath,
      file_path: form.filePath,
      format: parsed.data.format,
      pages: parsed.data.pages ? Number(parsed.data.pages) : null,
      language: parsed.data.language.trim() || null,
      publisher: parsed.data.publisher.trim() || null,
      published_at: parsed.data.publishedAt || null,
      rating: Number(parsed.data.rating),
      access: parsed.data.access,
      status: parsed.data.status,
      is_featured: parsed.data.isFeatured,
      genre_ids: parsed.data.genreIds,
    };

    setPending(true);
    try {
      const result = await saveBook(payload);
      if (!result.ok) {
        const message = actionMessage(result, dict);
        setError(message);
        toast.error(message);
        return;
      }
      toast.success(book ? dict.admin.saveSuccess : dict.admin.createSuccess);
      router.push(localePath(locale, "/admin/livros"));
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
          <Field label={dict.common.author} htmlFor="author_id">
            <Select
              id="author_id"
              name="author_id"
              value={form.authorId}
              onChange={(e) => update("authorId", e.target.value)}
            >
              <option value="">—</option>
              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={dict.admin.format} htmlFor="format">
            <Select
              id="format"
              name="format"
              value={form.format}
              onChange={(e) => update("format", e.target.value as FormState["format"])}
            >
              <option value="pdf">PDF</option>
              <option value="epub">EPUB</option>
            </Select>
          </Field>
          <Field label={dict.common.pages} htmlFor="pages">
            <Input
              id="pages"
              name="pages"
              inputMode="numeric"
              maxLength={6}
              value={form.pages}
              onChange={(e) => update("pages", e.target.value)}
            />
          </Field>
          <Field label={dict.common.language} htmlFor="language">
            <Input
              id="language"
              name="language"
              maxLength={20}
              placeholder="PT"
              value={form.language}
              onChange={(e) => update("language", e.target.value)}
            />
          </Field>
          <Field label={dict.admin.publisher} htmlFor="publisher">
            <Input
              id="publisher"
              name="publisher"
              maxLength={300}
              value={form.publisher}
              onChange={(e) => update("publisher", e.target.value)}
            />
          </Field>
          <Field label={dict.admin.publishedAt} htmlFor="published_at">
            <Input
              id="published_at"
              name="published_at"
              type="date"
              value={form.publishedAt}
              onChange={(e) => update("publishedAt", e.target.value)}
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
        <h2 className="text-base font-semibold text-white">{dict.admin.uploadCover}</h2>
        <div className="grid gap-6 md:grid-cols-2">
          <ImageUploadField
            label={dict.admin.coverPreview}
            value={form.coverPath}
            onChange={(path) => update("coverPath", path)}
            buildPath={() => `books/${mediaSlug()}-cover.jpg`}
          />
          <FileUploadField
            label={dict.admin.bookFile}
            value={form.filePath}
            onChange={(path) => update("filePath", path)}
            buildPath={(file, fallback) =>
              `books/${mediaSlug()}.${fileExtension(file, fallback)}`
            }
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
          onClick={() => router.push(localePath(locale, "/admin/livros"))}
        >
          {dict.admin.backToList}
        </Button>
      </div>
    </form>
  );
}
