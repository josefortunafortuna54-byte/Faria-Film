"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { AdminBook } from "@/lib/admin-data";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { deleteBook } from "@/lib/actions/admin/catalog";
import { publicCoverUrl } from "@/lib/storage";
import { Table, TH, TD, TR } from "@/components/admin/table";
import { AccessBadge, FeaturedBadge, StatusBadge } from "@/components/admin/badges";
import { EmptyState } from "@/components/ui/state";

export function BooksTable({ items }: { items: AdminBook[] }) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();

  async function onDelete(id: string) {
    if (!window.confirm(dict.admin.confirmDelete)) return;
    const result = await deleteBook(id);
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
            href={localePath(locale, "/admin/livros/novo")}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
          >
            <Plus size={15} aria-hidden="true" />
            {dict.admin.newBook}
          </Link>
        }
      />
    );
  }

  return (
    <Table>
      <thead>
        <tr>
          <TH>{dict.admin.coverPreview}</TH>
          <TH>{dict.admin.titleField}</TH>
          <TH>{dict.common.author}</TH>
          <TH>{dict.admin.format}</TH>
          <TH>{dict.admin.accessLevel}</TH>
          <TH>{dict.admin.status}</TH>
          <TH>{dict.admin.featured}</TH>
          <TH className="text-right">{dict.admin.action}</TH>
        </tr>
      </thead>
      <tbody>
        {items.map((book) => {
          const cover = publicCoverUrl(book.cover_path);
          return (
            <TR key={book.id}>
              <TD>
                <span className="block size-12 overflow-hidden rounded-lg bg-ink-700">
                  {cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" className="size-full object-cover" />
                  )}
                </span>
              </TD>
              <TD>
                <span className="block max-w-52 truncate font-semibold text-white">
                  {book.title}
                </span>
                <span className="block max-w-52 truncate text-xs text-mist-500">
                  /{book.slug}
                </span>
              </TD>
              <TD>
                <span className="block max-w-36 truncate">
                  {book.authors?.name ?? "—"}
                </span>
              </TD>
              <TD className="uppercase">{book.format}</TD>
              <TD>
                <AccessBadge
                  access={book.access}
                  labels={{ free: dict.common.free, premium: dict.common.premium }}
                />
              </TD>
              <TD>
                <StatusBadge
                  status={book.status}
                  labels={{ published: dict.admin.published, draft: dict.admin.draft }}
                />
              </TD>
              <TD>
                <FeaturedBadge featured={book.is_featured} label={dict.admin.featured} />
              </TD>
              <TD>
                <span className="flex items-center justify-end gap-2">
                  <Link
                    href={localePath(locale, `/admin/livros/${book.id}`)}
                    aria-label={dict.common.edit}
                    className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-white/30 hover:text-white"
                  >
                    <Pencil size={15} aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    aria-label={dict.common.delete}
                    onClick={() => onDelete(book.id)}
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
