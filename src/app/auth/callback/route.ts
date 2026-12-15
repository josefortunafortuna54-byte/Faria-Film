import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { locales } from "@/i18n/config";

const SAFE_PATH = new RegExp(
  `^/(?:${locales.join("|")})(/[A-Za-z0-9\\-_/?=&%]*)?$`,
);

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/pt";
  const next = SAFE_PATH.test(nextParam) ? nextParam : "/pt";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/pt/entrar`);
}
