"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { Author } from "@/types/database";
import type { AuthorPayload } from "@/lib/actions/admin/types";
import { saveAuthor } from "@/lib/actions/admin/catalog";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { slugify } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { AdminCard } from "@/components/admin/page-header";
import { Field } from "@/components/admin/fields";
import { ImageUploadField } from "@/components/admin/image-upload";

const authorFormSchema = z.object({
  name: z.string().trim().min(1).max(300),
  slug: z.string().max(300),
  bio: z.string().max(20000),
});

type FormState = {
  name: string;
  slug: string;
  bio: string;
  photoPath: string | null;
};

function initialState(author: Author | null): FormState {
  return {
    name: author?.name ?? "",
    slug: author?.slug ?? "",
    bio: author?.bio ?? "",
    photoPath: author?.photo_path ?? null,
  };
}

export function AuthorForm({ author }: { author: Author | null }) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();

  const [form, setForm] = useState<FormState>(() => initialState(author));
  const [slugEdited, setSlugEdited] = useState(Boolean(author));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateName(value: string) {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: slugEdited ? prev.slug : slugify(value),
    }));
  }

  function mediaSlug() {
    return form.slug.trim() || slugify(form.name) || `autor-${Date.now()}`;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = authorFormSchema.safeParse(form);
    if (!parsed.success) {
      setError(dict.admin.validationError);
      return;
    }

    const payload: AuthorPayload = {
      id: author?.id,
      name: parsed.data.name,
      slug: parsed.data.slug || slugify(parsed.data.name),
      bio: parsed.data.bio.trim() || null,
      photo_path: form.photoPath,
    };

    setPending(true);
    try {
      const result = await saveAuthor(payload);
      if (!result.ok) {
        const message = actionMessage(result, dict);
        setError(message);
        toast.error(message);
        return;
      }
      toast.success(author ? dict.admin.saveSuccess : dict.admin.createSuccess);
      router.push(localePath(locale, "/admin/autores"));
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
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={dict.admin.name} htmlFor="name">
            <Input
              id="name"
              name="name"
              required
              maxLength={300}
              value={form.name}
              onChange={(e) => updateName(e.target.value)}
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
        <Field label={dict.admin.bio} htmlFor="bio">
          <Textarea
            id="bio"
            name="bio"
            maxLength={20000}
            value={form.bio}
            onChange={(e) => update("bio", e.target.value)}
          />
        </Field>
        <ImageUploadField
          label={dict.admin.uploadPhoto}
          value={form.photoPath}
          onChange={(path) => update("photoPath", path)}
          buildPath={() => `authors/${mediaSlug()}-photo.jpg`}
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
          onClick={() => router.push(localePath(locale, "/admin/autores"))}
        >
          {dict.admin.backToList}
        </Button>
      </div>
    </form>
  );
}
