import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { User } from "lucide-react";
import { ProfileForm } from "./components/profile-form";
import { PasswordForm } from "./components/password-form";
import { SubscriptionCard } from "./components/subscription-card";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { getActiveSubscription } from "@/lib/queries";
import {
  getLatestSubscriptions,
  getUserOnlinePayments,
  getUserProofs,
} from "@/lib/premium-data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.profile.title };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(localePath(locale, `/entrar?next=${encodeURIComponent(localePath(locale, "/perfil"))}`));

  const [
    { data: profileRow },
    activeSub,
    latestSubs,
    proofs,
    onlinePayments,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, created_at")
      .eq("id", user.id)
      .limit(1),
    getActiveSubscription(supabase, user.id),
    getLatestSubscriptions(supabase, user.id, ["pending", "rejected"], 5),
    getUserProofs(supabase, user.id),
    getUserOnlinePayments(supabase, user.id),
  ]);

  const profile = profileRow?.[0] ?? null;
  const displayName =
    profile?.display_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    "";
  const memberSince = profile?.created_at || user.created_at;

  const pendingSubs = latestSubs.filter((s) => s.status === "pending");

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-8">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-xl font-black text-white">
          <User size={24} aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            {dict.profile.title}
          </h1>
          <p className="text-sm text-mist-400">
            {dict.profile.memberSince}: {formatDate(memberSince, locale)}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-6">
        <ProfileForm initialName={displayName} email={user.email ?? ""} />
        <PasswordForm />
        <SubscriptionCard
          dict={dict}
          locale={locale}
          active={activeSub}
          pending={pendingSubs}
          proofs={proofs}
          onlinePayments={onlinePayments}
        />
      </div>
    </div>
  );
}
