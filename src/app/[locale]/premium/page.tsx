import type { Metadata } from "next";
import { Crown, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/ui/state";
import { PlanCard } from "./components/plan-card";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getActiveSubscription } from "@/lib/queries";
import { listActivePlans } from "@/lib/premium-data";
import { localizedAlternates, pageOpenGraph } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return {
    title: dict.premium.title,
    description: dict.premium.subtitle,
    alternates: localizedAlternates(locale, "/premium"),
    openGraph: pageOpenGraph(locale, "/premium"),
  };
}

export default async function PremiumPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let plans: Awaited<ReturnType<typeof listActivePlans>> = [];
  let activePlanId: string | null = null;

  try {
    const supabase = await createClient();
    const [
      plansData,
      {
        data: { user },
      },
    ] = await Promise.all([listActivePlans(supabase), supabase.auth.getUser()]);
    plans = plansData;

    if (user) {
      const active = await getActiveSubscription(supabase, user.id);
      activePlanId = active?.plans?.id ?? null;
    }
  } catch {
    // Sem Supabase configurado — mostra estado vazio.
  }

  return (
    <div className="pb-10">
      <section className="relative isolate overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(225,29,46,0.18),transparent_55%),linear-gradient(180deg,#0a0f1e,#05070f)]" />
        <div className="relative mx-auto max-w-[1600px] px-4 py-14 md:px-8 md:py-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-mist-300">
            <Crown size={14} aria-hidden="true" />
            {dict.premium.title}
          </p>
          <h1 className="mt-4 max-w-2xl text-4xl font-black leading-[1.05] tracking-tight text-white md:text-5xl">
            {dict.premium.title}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-mist-300">
            {dict.premium.subtitle}
          </p>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1600px] flex-col gap-12 px-4 pt-10 md:px-8">
        <section aria-label={dict.premium.howItWorks}>
          <h2 className="text-xl font-bold text-white">{dict.premium.howItWorks}</h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-3">
            {[dict.premium.step1, dict.premium.step2, dict.premium.step3].map(
              (step, index) => (
                <li
                  key={step}
                  className="flex gap-3 rounded-2xl border border-white/10 bg-ink-900/60 p-5"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-mist-300">{step}</p>
                </li>
              ),
            )}
          </ol>
        </section>

        <section aria-label={dict.premium.title}>
          {plans.length === 0 ? (
            <EmptyState
              title={dict.premium.noPlans}
              description={dict.premium.subtitle}
              icon={<Sparkles size={26} aria-hidden="true" />}
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  locale={locale}
                  dict={dict}
                  isCurrent={activePlanId === plan.id}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
