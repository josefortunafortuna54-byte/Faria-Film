"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { adminGateLogin } from "@/lib/actions/admin/access";

export function AdminGate() {
  const dict = useDict();
  const locale = useLocale();

  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const result = await adminGateLogin({ password });
      if (!result.ok) {
        setError(
          result.code === "validation"
            ? dict.admin.gateConfigError
            : dict.admin.gateError,
        );
        return;
      }
      window.location.href = localePath(locale, "/admin");
    } catch {
      setError(dict.admin.gateError);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
        <ShieldAlert size={30} aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-black tracking-tight text-white">
        {dict.admin.gateTitle}
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-mist-400">
        {dict.admin.gateDescription}
      </p>

      <form onSubmit={onSubmit} className="mt-8 w-full text-left">
        <Label htmlFor="admin-gate-password">{dict.admin.gatePassword}</Label>
        <div className="relative">
          <Input
            id="admin-gate-password"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••"
            required
            disabled={pending}
            className="pr-11"
          />
          <KeyRound
            size={16}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-mist-500"
            aria-hidden="true"
          />
        </div>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-400">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending} className="mt-4 w-full">
          {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          {dict.admin.gateSubmit}
        </Button>
      </form>
    </div>
  );
}
