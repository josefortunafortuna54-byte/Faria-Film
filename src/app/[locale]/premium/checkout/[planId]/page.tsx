import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Crown, Wallet } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CheckoutPanel } from "./components/checkout-panel";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/format";
import {
  getActivePlanById,
  getPendingSubscription,
} from "@/lib/premium-data";
import { activePaymentAccounts, company } from "@/lib/company";
import {
  isMulticaixaConfigured,
  isPaypalConfigured,
  isStripeConfigured,
} from "@/lib/payments/config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; planId: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.checkout.title };
}

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; planId: string }>;
  searchParams: Promise<{ session_id?: string | string[] }>;
}) {
  const { locale, planId } = await params;
  const { session_id } = await searchParams;
  if (!isLocale(locale)) notFound();

  const stripeSessionId =
    typeof session_id === "string" && session_id ? session_id : null;

  const dict = await getDictionary(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(localePath(locale, `/entrar?next=${encodeURIComponent(localePath(locale, `/premium/checkout/${planId}`))}`));

  const plan = await getActivePlanById(supabase, planId);
  if (!plan) notFound();

  const pendingSub = await getPendingSubscription(supabase, user.id, plan.id);
  const paymentAccounts = activePaymentAccounts();
  const supportEmail = company.supportEmail;

  const onlineMethods = [
    isPaypalConfigured() ? "PayPal" : null,
    isStripeConfigured() ? "Stripe" : null,
    isMulticaixaConfigured() ? dict.checkout.methodMulticaixa : null,
  ].filter((method): method is string => method !== null);

  const planAccounts = paymentAccounts.filter(
    (entry) => entry.currency === plan.currency,
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-8">
      <Link
        href={localePath(locale, "/premium")}
        className="inline-flex items-center gap-2 text-sm text-mist-400 transition-colors hover:text-white"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {dict.common.back}
      </Link>

      <div className="mt-6 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
          <Crown size={20} aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            {dict.checkout.title}
          </h1>
          <p className="text-sm text-mist-400">{plan.name}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.2fr]">
        <aside className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-ink-900/60 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-mist-500">
              {dict.checkout.plan}
            </p>
            <p className="mt-1 text-base font-semibold text-white">{plan.name}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-mist-500">
              {dict.checkout.amount}
            </p>
            <p className="mt-1 text-2xl font-black text-white">
              {formatMoney(plan.price, plan.currency)}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-mist-500">
              {dict.premium.duration}
            </p>
            <p className="mt-1 text-sm text-mist-300">
              {plan.duration_days}{" "}
              {plan.duration_days === 1 ? dict.premium.day : dict.premium.days}
            </p>
          </div>

          <div className="border-t border-white/5 pt-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-white">
              <Wallet size={15} aria-hidden="true" />
              {dict.premium.payWith}
            </p>

            {onlineMethods.length > 0 && (
              <div className="mt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-mist-500">
                  {dict.checkout.tabOnline}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {onlineMethods.map((method) => (
                    <span
                      key={method}
                      className="rounded-full border border-brand-500/30 bg-brand-500/10 px-2.5 py-1 text-xs font-semibold text-brand-400"
                    >
                      {method}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-mist-500">
                {dict.checkout.tabManual}
              </p>
              <ul className="mt-1.5 flex flex-col gap-1 text-sm text-mist-400">
                <li>{dict.checkout.methodTransfer}</li>
                <li>{dict.checkout.methodMulticaixa}</li>
              </ul>
            </div>

            {planAccounts.length > 0 ? (
              <div className="mt-4 flex flex-col gap-3">
                {planAccounts.map(({ currency, account }) => (
                  <div
                    key={currency}
                    className="rounded-xl border border-white/10 bg-ink-800/70 p-3"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-mist-500">
                      {currency === "AOA" ? dict.premium.kz : dict.premium.usd}
                      {account.label ? ` · ${account.label}` : ""}
                    </p>
                    <p className="mt-1 break-all font-mono text-sm font-semibold text-white">
                      {account.account}
                    </p>
                    {account.holder && (
                      <p className="mt-1 text-sm text-mist-300">
                        {account.holder}
                      </p>
                    )}
                    {account.note && (
                      <p className="mt-1 text-xs leading-relaxed text-mist-400">
                        {account.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-mist-400">
                {dict.premium.instructions}
              </p>
            )}

            {supportEmail && (
              <p className="mt-3 text-sm text-mist-400">
                {dict.checkout.support}:{" "}
                <a
                  href={`mailto:${supportEmail}`}
                  className="text-brand-400 underline-offset-2 hover:underline"
                >
                  {supportEmail}
                </a>
              </p>
            )}
          </div>

          {pendingSub && (
            <div className="rounded-xl border border-gold-400/30 bg-gold-400/10 p-3">
              <Badge tone="warning">{dict.premium.pending}</Badge>
              <p className="mt-2 text-sm text-mist-300">
                {dict.checkout.pendingInfo}
              </p>
            </div>
          )}
        </aside>

        <CheckoutPanel
          planId={plan.id}
          subscriptionId={pendingSub?.id ?? null}
          userId={user.id}
          currency={plan.currency}
          planName={plan.name}
          price={plan.price}
          durationDays={plan.duration_days}
          paypalEnabled={isPaypalConfigured()}
          multicaixaEnabled={isMulticaixaConfigured()}
          stripeEnabled={isStripeConfigured()}
          stripeSessionId={stripeSessionId}
        />
      </div>
    </div>
  );
}
