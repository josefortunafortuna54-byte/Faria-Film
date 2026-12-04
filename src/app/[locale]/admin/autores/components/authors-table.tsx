"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Author } from "@/types/database";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { deleteAuthor } from "@/lib/actions/admin/catalog";
import { publicCoverUrl } from "@/lib/storage";
import { Table, TH, TD, TR } from "@/components/admin/table";
import { EmptyState } from "@/components/ui/state";

export function AuthorsTable({ items }: { items: Author[] }) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();

  async function onDelete(id: string) {
    if (!window.confirm(dict.admin.confirmDelete)) return;
    const result = await deleteAuthor(id);
    if (!result.ok) {
      toast.error(actionMessage(result, dict, dict.admin.errorDelete));
      return;
    }
    toast.success(dict.admin.deleteSuccess);
    router.refresh();
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title={dict.admin.noRecords}
        description={dict.admin.noRecordsDescription}
        action={
          <Link
            href={localePath(locale, "/admin/autores/novo")}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
          >
            <Plus size={15} aria-hidden="true" />
            {dict.admin.newAuthor}
          </Link>
        }
      />
    );
  }

  return (
    <Table>
      <thead>
        <tr>
          <TH>{dict.admin.uploadPhoto}</TH>
          <TH>{dict.admin.name}</TH>
          <TH>{dict.admin.slug}</TH>
          <TH>{dict.admin.bio}</TH>
          <TH className="text-right">{dict.admin.action}</TH>
        </tr>
      </thead>
      <tbody>
        {items.map((author) => {
          const photo = publicCoverUrl(author.photo_path);
          return (
            <TR key={author.id}>
              <TD>
                <span className="block size-12 overflow-hidden rounded-full bg-ink-700">
                  {photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt="" className="size-full object-cover" />
                  )}
                </span>
              </TD>
              <TD>
                <span className="block max-w-48 truncate font-semibold text-white">
                  {author.name}
                </span>
              </TD>
              <TD>
                <span className="block max-w-40 truncate text-mist-500">
                  /{author.slug}
                </span>
              </TD>
              <TD>
                <span className="block max-w-64 truncate">
                  {author.bio ?? "—"}
                </span>
              </TD>
              <TD>
                <span className="flex items-center justify-end gap-2">
                  <Link
                    href={localePath(locale, `/admin/autores/${author.id}`)}
                    aria-label={dict.common.edit}
                    className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-white/30 hover:text-white"
                  >
                    <Pencil size={15} aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    aria-label={dict.common.delete}
                    onClick={() => onDelete(author.id)}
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
