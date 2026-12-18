"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { UserPlus, Mail, Lock, User } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";

const registerSchema = z
  .object({
    name: z.string().trim().min(1),
    email: z.email(),
    password: z.string().min(6),
    confirm: z.string().min(1),
  })
  .refine((data) => data.password === data.confirm, {
    path: ["confirm"],
    message: "mismatch",
  });

function mapAuthError(message: string, fallback: string): string {
  const m = message.toLowerCase();
  if (m.includes("already registered") || m.includes("already been registered")) {
    return "__EMAIL_TAKEN__";
  }
  if (m.includes("should be at least")) return "__PASSWORD_TOO_SHORT__";
  if (m.includes("valid email")) return "__INVALID_EMAIL__";
  return fallback;
}

function safeNext(value: string | null, fallback: string): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

function RegisterInner() {
  const dict = useDict();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const nextPath = safeNext(searchParams.get("next"), localePath(locale, "/"));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function resolveError(code: string): string {
    switch (code) {
      case "__EMAIL_TAKEN__":
        return dict.auth.emailTaken;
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
    setNotice(null);

    const parsed = registerSchema.safeParse({ name, email, password, confirm });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      if (issue?.message === "mismatch") {
        setError(dict.auth.passwordMismatch);
      } else if (issue?.path[0] === "password") {
        setError(
          password.length < 6 && password.length > 0
            ? dict.auth.passwordTooShort
            : dict.auth.required,
        );
      } else if (issue?.path[0] === "email") {
        setError(dict.auth.invalidEmail);
      } else {
        setError(dict.auth.required);
      }
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { data: { full_name: parsed.data.name } },
      });
      if (authError) {
        setError(resolveError(mapAuthError(authError.message, dict.auth.genericError)));
        return;
      }
      if (!data.session) {
        setNotice(dict.auth.confirmEmail);
        return;
      }
      window.location.href = nextPath;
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
          <UserPlus size={22} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-black tracking-tight text-white">
          {dict.auth.registerTitle}
        </h1>
        <p className="mt-1 text-sm text-mist-400">{dict.auth.registerSubtitle}</p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          <div>
            <Label htmlFor="name">{dict.auth.name}</Label>
            <div className="relative">
              <User
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500"
                aria-hidden="true"
              />
              <Input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={dict.auth.name}
                className="pl-10"
              />
            </div>
          </div>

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
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-10"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="confirm">{dict.auth.confirmPassword}</Label>
            <div className="relative">
              <Lock
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500"
                aria-hidden="true"
              />
              <Input
                id="confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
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
          {notice && (
            <p role="status" className="text-sm text-success-400">
              {notice}
            </p>
          )}

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? dict.common.loading : dict.auth.registerButton}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-mist-400">
          {dict.auth.hasAccount}{" "}
          <Link
            href={localePath(locale, `/entrar?next=${encodeURIComponent(nextPath)}`)}
            className="font-semibold text-brand-400 transition-colors hover:text-brand-500"
          >
            {dict.auth.loginButton}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterInner />
    </Suspense>
  );
}
