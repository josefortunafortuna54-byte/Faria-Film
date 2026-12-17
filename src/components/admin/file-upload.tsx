"use client";

import { useRef, useState } from "react";
import { FileUp, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDict } from "@/i18n/LocaleProvider";
import { fileExtension, uploadToMedia } from "./uploads";
import { Button } from "@/components/ui/button";

const DEFAULT_MAX_SIZE = 100 * 1024 * 1024;

export function FileUploadField({
  label,
  value,
  onChange,
  buildPath,
  accept = ".pdf,.epub,application/pdf,application/epub+zip",
  upload = uploadToMedia,
  maxSize = DEFAULT_MAX_SIZE,
  buttonLabel,
}: {
  label: string;
  value: string | null;
  onChange: (path: string | null) => void;
  buildPath: (file: File, extension: string) => string;
  accept?: string;
  upload?: (path: string, file: File) => Promise<string>;
  /** Tamanho máximo em bytes (por omissão 100 MB). */
  maxSize?: number;
  /** Texto do botão de upload (por omissão: o de livro). */
  buttonLabel?: string;
}) {
  const dict = useDict();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > maxSize) {
      toast.error(dict.admin.uploadError);
      return;
    }
    const ext = fileExtension(file, "pdf");

    setUploading(true);
    try {
      const stored = await upload(buildPath(file, ext), file);
      onChange(stored);
      toast.success(dict.admin.uploadSuccess);
    } catch {
      toast.error(dict.admin.uploadError);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const fileName = value ? value.split("/").pop() ?? value : null;

  return (
    <div>
      <p className="mb-1.5 block text-sm font-medium text-mist-300">{label}</p>
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(event) => onFile(event.target.files?.[0])}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          ) : (
            <FileUp size={14} aria-hidden="true" />
          )}
            {uploading
              ? dict.admin.uploading
              : (buttonLabel ?? dict.admin.uploadBookFile)}
        </Button>

        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={uploading}
            onClick={() => onChange(null)}
            className="text-mist-400 hover:text-brand-400"
          >
            <Trash2 size={14} aria-hidden="true" />
            {dict.common.delete}
          </Button>
        )}

        <span className="max-w-full truncate text-xs text-mist-500">
          {fileName ?? dict.admin.noFileSelected}
        </span>
      </div>
    </div>
  );
}
