"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { Genre } from "@/types/database";
import type { GenrePayload } from "@/lib/actions/admin/types";
import { deleteGenre, saveGenre } from "@/lib/actions/admin/catalog";
import { useDict } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { slugify } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminCard } from "@/components/admin/page-header";
import { Field } from "@/components/admin/fields";
import { Table, TH, TD, TR } from "@/components/admin/table";
import { EmptyState } from "@/components/ui/state";

const genreSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().max(150),
});

type Draft = { id?: string; name: string; slug: string; slugEdited: boolean };

export function GenresManager({ genres }: { genres: Genre[] }) {
  const dict = useDict();
  const router = useRouter();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function newDraft() {
    setError(null);
    setDraft({ name: "", slug: "", slugEdited: false });
  }

  function editDraft(genre: Genre) {
    setError(null);
    setDraft({
      id: genre.id,
      name: genre.name,
      slug: genre.slug,
      slugEdited: true,
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!draft) return;

    const parsed = genreSchema.safeParse({
      name: draft.name,
      slug: draft.slug || slugify(draft.name),
    });
    if (!parsed.success) {
      setError(dict.admin.validationError);
      return;
    }

    const payload: GenrePayload = {
      id: draft.id,
      name: parsed.data.name,
      slug: parsed.data.slug,
    };

    setPending(true);
    try {
      const result = await saveGenre(payload);
      if (!result.ok) {
        const message = actionMessage(result, dict);
        setError(message);
        toast.error(message);
        return;
      }
      toast.success(draft.id ? dict.admin.saveSuccess : dict.admin.createSuccess);
      setDraft(null);
      router.refresh();
    } catch {
      setError(dict.admin.errorSave);
      toast.error(dict.admin.errorSave);
    } finally {
      setPending(false);
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm(dict.admin.confirmDelete)) return;
    const result = await deleteGenre(id);
    if (!result.ok) {
      toast.error(actionMessage(result, dict, dict.admin.errorDelete));
      return;
    }
    toast.success(dict.admin.deleteSuccess);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminCard className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">{dict.admin.genres}</h2>
          {!draft && (
            <Button type="button" size="sm" onClick={newDraft}>
              <Plus size={15} aria-hidden="true" />
              {dict.admin.newGenre}
            </Button>
          )}
        </div>

        {draft && (
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <p className="text-sm font-semibold text-white">
              {draft.id ? dict.admin.editGenre : dict.admin.newGenre}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={dict.admin.name} htmlFor="genre_name">
                <Input
                  id="genre_name"
                  required
                  maxLength={100}
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            name: e.target.value,
                            slug: prev.slugEdited
                              ? prev.slug
                              : slugify(e.target.value),
                          }
                        : prev,
                    )
                  }
                />
              </Field>
              <Field label={dict.admin.slug} htmlFor="genre_slug">
                <Input
                  id="genre_slug"
                  maxLength={150}
                  value={draft.slug}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev
                        ? { ...prev, slug: e.target.value, slugEdited: true }
                        : prev,
                    )
                  }
                />
              </Field>
            </div>
            {error && (
              <p role="alert" className="text-sm text-brand-400">
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <Button type="submit" size="sm" disabled={pending}>
                <Save size={14} aria-hidden="true" />
                {pending ? dict.common.loading : dict.common.save}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setDraft(null)}
              >
                <X size={14} aria-hidden="true" />
                {dict.common.cancel}
              </Button>
            </div>
          </form>
        )}
      </AdminCard>

      {genres.length === 0 ? (
        <EmptyState
          title={dict.admin.noRecords}
          description={dict.admin.noRecordsDescription}
          action={
            !draft ? (
              <Button type="button" size="sm" onClick={newDraft}>
                <Plus size={15} aria-hidden="true" />
                {dict.admin.newGenre}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <TH>{dict.admin.name}</TH>
              <TH>{dict.admin.slug}</TH>
              <TH className="text-right">{dict.admin.action}</TH>
            </tr>
          </thead>
          <tbody>
            {genres.map((genre) => (
              <TR key={genre.id}>
                <TD>
                  <span className="font-semibold text-white">{genre.name}</span>
                </TD>
                <TD>
                  <span className="text-mist-500">/{genre.slug}</span>
                </TD>
                <TD>
                  <span className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      aria-label={dict.common.edit}
                      onClick={() => editDraft(genre)}
                      className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-white/30 hover:text-white"
                    >
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={dict.common.delete}
                      onClick={() => onDelete(genre.id)}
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
    </div>
  );
}
