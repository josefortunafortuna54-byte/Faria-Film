"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText, Upload } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import { uploadFile } from "@/lib/storage";
import { submitPaymentProof } from "@/lib/actions/premium";
import { MethodHeader } from "./method-header";

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "application/pdf",
];

function safeFileName(name: string): string {
  const cleaned = name.replace(/[^\w.\-]+/g, "_");
  return cleaned.slice(-80) || "proof";
}

function buildProofSchema() {
  return z.object({
    method: z.enum(["transfer", "multicaixa"]),
    reference: z.string().trim().max(120),
    file: z
      .instanceof(File)
      .refine((f) => f.size > 0, "empty")
      .refine((f) => f.size <= MAX_SIZE, "size")
      .refine((f) => ALLOWED_TYPES.includes(f.type), "type"),
  });
}

export function ProofForm({
  planId,
  subscriptionId,
  userId,
}: {
  planId: string;
  subscriptionId: string | null;
  userId: string;
}) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("file");
    const parsed = buildProofSchema().safeParse({
      method: formData.get("method") ?? "transfer",
      reference: String(formData.get("reference") ?? ""),
      file,
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      if (issue?.message === "size" || issue?.message === "type") {
        setError(dict.checkout.invalidFile);
      } else {
        setError(dict.checkout.fileRequired);
      }
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const path = `${userId}/${Date.now()}-${safeFileName(parsed.data.file.name)}`;
      const { error: uploadError } = await uploadFile(
        supabase,
        "proofs",
        path,
        parsed.data.file,
      );
      if (uploadError) {
        setError(dict.auth.genericError);
        return;
      }

      const result = await submitPaymentProof({
        planId,
        subscriptionId,
        method: parsed.data.method,
        reference: parsed.data.reference,
        filePath: path,
        locale,
      });

      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success(dict.checkout.success);
      formRef.current?.reset();
      router.push(localePath(locale, "/perfil"));
    } catch {
      setError(dict.auth.genericError);
      toast.error(dict.auth.genericError);
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="flex flex-col gap-4"
    >
      <MethodHeader
        icon={FileText}
        title={dict.premium.paymentProof}
        description={dict.premium.step2}
      />

      <div>
        <Label htmlFor="method">{dict.checkout.method}</Label>
        <select
          id="method"
          name="method"
          defaultValue="transfer"
          className="h-11 w-full rounded-xl border border-white/10 bg-ink-800 px-4 text-sm text-white transition-colors focus:border-brand-500 focus:outline-none"
        >
          <option value="transfer">{dict.checkout.methodTransfer}</option>
          <option value="multicaixa">{dict.checkout.methodMulticaixa}</option>
        </select>
      </div>

      <div>
        <Label htmlFor="reference">{dict.checkout.reference}</Label>
        <Input
          id="reference"
          name="reference"
          type="text"
          maxLength={120}
          placeholder={dict.checkout.referencePlaceholder}
        />
      </div>

      <div>
        <Label htmlFor="file">{dict.checkout.fileLabel}</Label>
        <input
          id="file"
          name="file"
          type="file"
          required
          accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf"
          className="block w-full cursor-pointer rounded-xl border border-dashed border-white/15 bg-ink-800 px-4 py-3 text-sm text-mist-300 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink-700 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-ink-600"
        />
        <p className="mt-1.5 text-xs text-mist-500">{dict.premium.uploadHint}</p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-brand-400">
          {error}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full">
        <Upload size={16} aria-hidden="true" />
        {pending ? dict.checkout.uploading : dict.checkout.submit}
      </Button>
    </form>
  );
}
