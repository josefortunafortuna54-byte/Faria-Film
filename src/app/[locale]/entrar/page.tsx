"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { LogIn, Mail, Lock } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

function mapAuthError(message: string, fallback: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "__INVALID_CREDENTIALS__";
  if (m.includes("email not confirmed")) return "__EMAIL_NOT_CONFIRMED__";
  if (m.includes("should be at least")) return "__PASSWORD_TOO_SHORT__";
  if (m.includes("valid email")) return "__INVALID_EMAIL__";
  return fallback;
}

export default function LoginPage() {
  const dict = useDict();
  const locale = useLocale();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function resolveError(code: string): string {
    switch (code) {
      case "__INVALID_CREDENTIALS__":
        return dict.auth.invalidCredentials;
      case "__EMAIL_NOT_CONFIRMED__":
        return dict.auth.emailNotConfirmed;
      case "__PASSWORD_TOO_SHORT__":
        return dict.auth.passwordTooShort;
      case "__INVALID_EMAIL__":
        return dict.auth.invalidEmail;
      default:
        return code;
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(
        issue?.path[0] === "email"
          ? dict.auth.invalidEmail
          : dict.auth.required,
      );
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (authError) {
        setError(resolveError(mapAuthError(authError.message, dict.auth.genericError)));
        return;
      }
      window.location.href = localePath(locale, "/");
    } catch {
      setError(dict.auth.genericError);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="animate-fade-in-up rounded-2xl border border-white/10 bg-ink-900/70 p-6 md:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
          <LogIn size={22} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-black tracking-tight text-white">
          {dict.auth.loginTitle}
        </h1>
        <p className="mt-1 text-sm text-mist-400">{dict.auth.loginSubtitle}</p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          <div>
            <Label htmlFor="email">{dict.auth.email}</Label>
            <div className="relative">
              <Mail
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500"
                aria-hidden="true"
              />
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@email.com"
                className="pl-10"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="password">{dict.auth.password}</Label>
            <div className="relative">
              <Lock
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500"
                aria-hidden="true"
              />
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-10"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-brand-400">
              {resolveError(error)}
            </p>
          )}

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? dict.common.loading : dict.auth.loginButton}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-mist-400">
          {dict.auth.noAccount}{" "}
          <Link
            href={localePath(locale, "/registar")}
            className="font-semibold text-brand-400 transition-colors hover:text-brand-500"
          >
            {dict.auth.registerButton}
          </Link>
        </p>
      </div>
    </div>
  );
}
