"use client";

import { useState, type FormEvent } from "react";
import { LogOut, Save, User } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import { updateProfileAction } from "@/lib/actions/auth";

const nameSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
});

export function ProfileForm({
  initialName,
  email,
}: {
  initialName: string;
  email: string;
}) {
  const dict = useDict();
  const locale = useLocale();

  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = nameSchema.safeParse({
      displayName: String(formData.get("displayName") ?? ""),
    });
    if (!parsed.success) {
      setError(dict.auth.required);
      return;
    }

    setPending(true);
    try {
      const result = await updateProfileAction({
        displayName: parsed.data.displayName,
        locale,
      });
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(dict.profile.profileUpdated);
    } catch {
      setError(dict.auth.genericError);
      toast.error(dict.auth.genericError);
    } finally {
      setPending(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      window.location.href = localePath(locale, "/");
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-ink-900/60 p-6">
      <div className="flex items-center gap-2">
        <User size={18} className="text-brand-400" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-white">
          {dict.profile.personalInfo}
        </h2>
      </div>

      <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
        <div>
          <Label htmlFor="displayName">{dict.auth.name}</Label>
          <Input
            id="displayName"
            name="displayName"
            type="text"
            required
            maxLength={80}
            defaultValue={initialName}
            autoComplete="name"
          />
        </div>

        <div>
          <Label htmlFor="email">{dict.auth.email}</Label>
          <Input id="email" type="email" value={email} disabled readOnly />
        </div>

        {error && (
          <p role="alert" className="text-sm text-brand-400">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending}>
            <Save size={16} aria-hidden="true" />
            {pending ? dict.common.loading : dict.profile.saveChanges}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={signOut}
            disabled={signingOut}
          >
            <LogOut size={16} aria-hidden="true" />
            {dict.nav.logout}
          </Button>
        </div>
      </form>
    </section>
  );
}
