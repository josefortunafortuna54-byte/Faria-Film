"use client";

import { useState, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useDict, useLocale } from "@/i18n/LocaleProvider";
import { changePasswordAction } from "@/lib/actions/auth";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(6),
    confirmPassword: z.string().min(1),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "mismatch",
  });

export function PasswordForm() {
  const dict = useDict();
  const locale = useLocale();

  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const parsed = passwordSchema.safeParse({
      currentPassword: String(formData.get("currentPassword") ?? ""),
      newPassword: String(formData.get("newPassword") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      if (issue?.message === "mismatch") {
        setError(dict.auth.passwordMismatch);
      } else if (issue?.path[0] === "newPassword") {
        setError(dict.auth.passwordTooShort);
      } else {
        setError(dict.auth.required);
      }
      return;
    }

    setPending(true);
    try {
      const result = await changePasswordAction({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        locale,
      });
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(dict.profile.passwordChanged);
      form.reset();
    } catch {
      setError(dict.auth.genericError);
      toast.error(dict.auth.genericError);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-ink-900/60 p-6">
      <div className="flex items-center gap-2">
        <KeyRound size={18} className="text-brand-400" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-white">
          {dict.profile.changePassword}
        </h2>
      </div>

      <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
        <div>
          <Label htmlFor="currentPassword">{dict.profile.currentPassword}</Label>
          <Input
            id="currentPassword"
            name="currentPassword"
            type="password"
            required
            autoComplete="current-password"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="newPassword">{dict.profile.newPassword}</Label>
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
            />
          </div>
          <div>
            <Label htmlFor="confirmPassword">{dict.auth.confirmPassword}</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-brand-400">
            {error}
          </p>
        )}

        <div>
          <Button type="submit" disabled={pending}>
            {pending ? dict.common.loading : dict.profile.changePassword}
          </Button>
        </div>
      </form>
    </section>
  );
}
