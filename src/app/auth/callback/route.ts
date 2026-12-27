import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { locales } from "@/i18n/config";

const SAFE_PATH = new RegExp(
  `^/(?:${locales.join("|")})(/[A-Za-z0-9\\-_/?=&%]*)?$`,
);

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthError =
    searchParams.get("error") ?? searchParams.get("error_code");
  const oauthErrorDescription = searchParams.get("error_description");
  const nextParam = searchParams.get("next") ?? "/pt";
  const next = SAFE_PATH.test(nextParam) ? nextParam : "/pt";

  if (oauthError) {
    console.error(
      "[auth/callback] OAuth error:",
      oauthError,
      oauthErrorDescription ?? "",
    );
    return NextResponse.redirect(`${origin}/pt/entrar?error=oauth`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error(
      "[auth/callback] exchangeCodeForSession failed:",
      error.message,
      error.status,
    );
    return NextResponse.redirect(`${origin}/pt/entrar?error=oauth`);
  }

  return NextResponse.redirect(`${origin}/pt/entrar`);
}
