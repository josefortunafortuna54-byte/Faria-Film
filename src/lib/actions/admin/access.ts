"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "./types";

/** Comparação de senha em tempo constante (hash SHA-256 + timingSafeEqual). */
function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function findUserIdByEmail(email: string): Promise<string | null> {
  const admin = createAdminClient();
  const perPage = 200;
  for (let page = 1; page <= 25; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error || !data) return null;
    const match = data.users.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase(),
    );
    if (match) return match.id;
    if (data.users.length < perPage) break;
  }
  return null;
}

/**
 * Login do painel admin apenas com a senha (env ADMIN_ACCESS_PASSWORD).
 * Valida a senha, cria/promove a conta interna (ADMIN_EMAIL) via service role
 * e inicia sessão Supabase — todo o resto do painel (RLS, requireAdmin)
 * passa a funcionar sem alterações.
 */
export async function adminGateLogin(input: {
  password: string;
}): Promise<ActionResult> {
  const expected = process.env.ADMIN_ACCESS_PASSWORD;
  const email = process.env.ADMIN_EMAIL;

  if (!expected || !email) return fail("validation");
  if (!input.password || !safeEqual(input.password, expected)) {
    await sleep(600);
    return fail("forbidden");
  }

  const supabase = await createClient();

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: expected,
  });

  if (signInError) {
    const admin = createAdminClient();
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password: expected,
      email_confirm: true,
    });

    if (createError && !/already/i.test(createError.message)) {
      return fail("db", createError.message);
    }

    const userId = created?.user?.id ?? (await findUserIdByEmail(email));
    if (!userId) return fail("db");

    // Conta já existente com password antiga (env girada): realinhar.
    if (createError) {
      const { error: passwordError } = await admin.auth.admin.updateUserById(userId, {
        password: expected,
      });
      if (passwordError) return fail("db", passwordError.message);
    }

    const { error: roleError } = await admin
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", userId);
    if (roleError) return fail("db", roleError.message);

    const { error: retryError } = await supabase.auth.signInWithPassword({
      email,
      password: expected,
    });
    if (retryError) return fail("unauthorized", retryError.message);
  } else {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const admin = createAdminClient();
      await admin.from("profiles").update({ role: "admin" }).eq("id", user.id);
    }
  }

  return ok();
}
