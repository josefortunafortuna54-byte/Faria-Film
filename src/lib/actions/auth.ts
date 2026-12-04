"use server";

import { z } from "zod";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isLocale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/premium-data";

function resolveLocale(locale: string) {
  return isLocale(locale) ? locale : defaultLocale;
}

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
});

export async function updateProfileAction(input: {
  displayName: string;
  locale: string;
}): Promise<ActionResult> {
  const dict = await getDictionary(resolveLocale(input.locale));

  const parsed = updateProfileSchema.safeParse({
    displayName: input.displayName,
  });
  if (!parsed.success) return { ok: false, error: dict.auth.required };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: dict.errors.unauthorized };

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName })
    .eq("id", user.id);
  if (error) return { ok: false, error: dict.auth.genericError };

  return { ok: true };
}

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6),
});

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  locale: string;
}): Promise<ActionResult> {
  const dict = await getDictionary(resolveLocale(input.locale));

  const parsed = changePasswordSchema.safeParse({
    currentPassword: input.currentPassword,
    newPassword: input.newPassword,
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    if (issue?.path[0] === "newPassword") {
      return { ok: false, error: dict.auth.passwordTooShort };
    }
    return { ok: false, error: dict.auth.required };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) return { ok: false, error: dict.errors.unauthorized };

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (verifyError) {
    const message = verifyError.message.toLowerCase();
    if (message.includes("email not confirmed")) {
      return { ok: false, error: dict.auth.emailNotConfirmed };
    }
    return { ok: false, error: dict.auth.currentPasswordWrong };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });
  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("should be at least")) {
      return { ok: false, error: dict.auth.passwordTooShort };
    }
    if (message.includes("different from")) {
      return { ok: false, error: dict.auth.passwordTooShort };
    }
    return { ok: false, error: dict.auth.genericError };
  }

  return { ok: true };
}
