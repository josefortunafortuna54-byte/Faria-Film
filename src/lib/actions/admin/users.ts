"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/types/database";
import { dbError, requireAdmin } from "./guard";
import { fail, ok, type ActionResult } from "./types";

/**
 * Lista os emails de todos os utilizadores.
 * `auth.users` não é acessível com a anon key, pelo que é usado o cliente
 * com service role (apenas aqui, dentro de uma server action).
 */
export async function getUserEmails(): Promise<Record<string, string>> {
  const guard = await requireAdmin();
  if (guard.result) return {};

  const admin = createAdminClient();
  const emails: Record<string, string> = {};
  const perPage = 200;
  let page = 1;

  for (let attempt = 0; attempt < 25; attempt++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error || !data) break;

    for (const user of data.users) {
      if (user.email) emails[user.id] = user.email;
    }

    if (data.users.length < perPage) break;
    page += 1;
  }

  return emails;
}

/** Promove ou reverte o papel de um utilizador na tabela profiles. */
export async function setUserRole(
  userId: string,
  role: UserRole,
): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (guard.result) return guard.result;
  if (!userId) return fail("validation");
  if (role !== "admin" && role !== "user") return fail("validation");

  const admin = createAdminClient();

  const { error } = await admin
    .from("profiles")
    .update({ role })
    .eq("id", userId)
    .select("id")
    .single();

  if (error) return dbError(error);
  return ok(userId);
}
