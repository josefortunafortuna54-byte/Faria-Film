"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDict } from "@/i18n/LocaleProvider";
import { publicCoverUrl } from "@/lib/storage";
import { uploadToCovers } from "./uploads";
import { Button } from "@/components/ui/button";

const MAX_SIZE = 8 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export function ImageUploadField({
  label,
  value,
  onChange,
  buildPath,
  upload = uploadToCovers,
}: {
  label: string;
  value: string | null;
  onChange: (path: string | null) => void;
  buildPath: (file: File) => string;
  upload?: (path: string, file: File) => Promise<string>;
}) {
  const dict = useDict();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const preview = publicCoverUrl(value);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      toast.error(dict.admin.uploadError);
      return;
    }
    if (file.size > MAX_SIZE) {
      toast.error(dict.admin.uploadError);
      return;
    }

    setUploading(true);
    try {
      const stored = await upload(buildPath(file), file);
      onChange(stored);
      toast.success(dict.admin.uploadSuccess);
    } catch {
      toast.error(dict.admin.uploadError);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <p className="mb-1.5 block text-sm font-medium text-mist-300">{label}</p>
      <div className="flex items-start gap-4">
        <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/15 bg-ink-800">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={label} className="size-full object-cover" />
          ) : (
            <ImagePlus size={22} className="text-mist-500" aria-hidden="true" />
          )}
        </div>

        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(",")}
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
              <ImagePlus size={14} aria-hidden="true" />
            )}
            {uploading ? dict.admin.uploading : dict.admin.selectFile}
          </Button>

          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={uploading}
              onClick={() => onChange(null)}
              className="justify-start text-mist-400 hover:text-brand-400"
            >
              <Trash2 size={14} aria-hidden="true" />
              {dict.common.delete}
            </Button>
          )}

          <p className="max-w-[22rem] truncate text-xs text-mist-500">
            {value ?? dict.admin.noFileSelected}
          </p>
        </div>
      </div>
    </div>
  );
}
