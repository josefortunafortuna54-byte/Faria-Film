"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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

function GoogleIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function safeNext(value: string | null, fallback: string): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

function LoginInner() {
  const dict = useDict();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const nextPath = safeNext(searchParams.get("next"), localePath(locale, "/"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "oauth" ? "__GOOGLE_ERROR__" : null,
  );
  const [pending, setPending] = useState(false);
  const [pendingGoogle, setPendingGoogle] = useState(false);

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
      case "__GOOGLE_ERROR__":
        return dict.auth.googleError;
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
      window.location.href = nextPath;
    } catch {
      setError(dict.auth.genericError);
    } finally {
      setPending(false);
    }
  }

  async function onGoogle() {
    setError(null);
    setPendingGoogle(true);
    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (oauthError) setError(dict.auth.genericError);
    } catch {
      setError(dict.auth.genericError);
    } finally {
      setPendingGoogle(false);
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

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wider text-mist-500">
            {dict.auth.or}
          </span>
          <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={onGoogle}
          disabled={pendingGoogle}
        >
          <GoogleIcon />
          {pendingGoogle
            ? dict.common.loading
            : dict.auth.continueWithGoogle}
        </Button>

        <p className="mt-6 text-center text-sm text-mist-400">
          {dict.auth.noAccount}{" "}
          <Link
            href={localePath(locale, `/registar?next=${encodeURIComponent(nextPath)}`)}
            className="font-semibold text-brand-400 transition-colors hover:text-brand-500"
          >
            {dict.auth.registerButton}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
