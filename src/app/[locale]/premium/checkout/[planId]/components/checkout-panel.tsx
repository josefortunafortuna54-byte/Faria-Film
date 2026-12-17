"use client";

import { useState } from "react";
import { CreditCard, Smartphone, Wallet, type LucideIcon } from "lucide-react";
import { useDict } from "@/i18n/LocaleProvider";
import { formatMoney } from "@/lib/format";
import {
  onlineProvidersForPlan,
  type OnlineProvider,
} from "@/lib/payments/rules";
import type { Currency } from "@/types/database";
import { MulticaixaForm } from "./multicaixa-form";
import { PayPalButton } from "./paypal-button";
import { ProofForm } from "./proof-form";
import { StripeButton } from "./stripe-button";

const providerIcon: Record<OnlineProvider, LucideIcon> = {
  stripe: CreditCard,
  paypal: Wallet,
  multicaixa: Smartphone,
};

export function CheckoutPanel({
  planId,
  subscriptionId,
  userId,
  currency,
  planName,
  price,
  durationDays,
  paypalEnabled,
  multicaixaEnabled,
  stripeEnabled,
  stripeSessionId,
}: {
  planId: string;
  subscriptionId: string | null;
  userId: string;
  currency: Currency;
  planName: string;
  price: number;
  durationDays: number;
  paypalEnabled: boolean;
  multicaixaEnabled: boolean;
  stripeEnabled: boolean;
  stripeSessionId: string | null;
}) {
  const dict = useDict();
  const available = onlineProvidersForPlan({ currency }).filter(
    (provider) =>
      provider === "paypal"
        ? paypalEnabled
        : provider === "stripe"
          ? stripeEnabled
          : multicaixaEnabled,
  );
  const onlineReady = available.length > 0;

  const [tab, setTab] = useState<"online" | "manual">(
    onlineReady ? "online" : "manual",
  );
  const [provider, setProvider] = useState<OnlineProvider | null>(
    stripeSessionId && available.includes("stripe")
      ? "stripe"
      : (available[0] ?? null),
  );
  const selected =
    provider && available.includes(provider) ? provider : available[0] ?? null;

  const showOnline = onlineReady && tab === "online";

  const providerLabel = (p: OnlineProvider) =>
    p === "paypal"
      ? "PayPal"
      : p === "stripe"
        ? "Stripe"
        : dict.checkout.methodMulticaixa;

  const tabClass = (active: boolean) =>
    active
      ? "rounded-lg bg-brand-500 px-4 py-2 text-sm font-bold text-white shadow-[0_8px_24px_-12px_rgba(225,29,46,0.8)]"
      : "rounded-lg px-4 py-2 text-sm font-semibold text-mist-400 transition-colors hover:text-white";

  const methodClass = (active: boolean) =>
    active
      ? "border-brand-500/70 bg-brand-500/15 text-white shadow-[0_0_24px_-8px_rgba(244,63,77,0.6)]"
      : "border-white/10 bg-ink-800/70 text-mist-400 hover:border-white/25 hover:text-white";

  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-white/10 bg-ink-900/60 p-6">
      <header className="flex items-start justify-between gap-4 rounded-xl border border-white/10 bg-ink-800/70 p-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-mist-500">
            {dict.checkout.summary}
          </p>
          <p className="mt-1.5 truncate text-sm font-semibold text-white">
            {planName}
          </p>
          <p className="mt-1 text-xs text-mist-400">
            {dict.premium.duration}: {durationDays} {dict.premium.days}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-mist-500">
            {dict.checkout.amount}
          </p>
          <p className="mt-1.5 text-xl font-black tracking-tight text-white">
            {formatMoney(price, currency)}
          </p>
        </div>
      </header>

      {onlineReady && (
        <div
          role="tablist"
          aria-label={dict.checkout.title}
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-ink-800/60 p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "online"}
            onClick={() => setTab("online")}
            className={tabClass(tab === "online")}
          >
            {dict.checkout.tabOnline}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "manual"}
            onClick={() => setTab("manual")}
            className={tabClass(tab === "manual")}
          >
            {dict.checkout.tabManual}
          </button>
        </div>
      )}

      <div className="rounded-xl border border-white/10 bg-ink-800/40 p-4 sm:p-5">
        {showOnline ? (
          <div className="flex flex-col gap-4">
            {available.length > 1 && (
              <div
                role="radiogroup"
                aria-label={dict.checkout.method}
                className="grid grid-cols-2 gap-2 sm:grid-cols-3"
              >
                {available.map((p) => {
                  const Icon = providerIcon[p];
                  const active = selected === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setProvider(p)}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${methodClass(active)}`}
                    >
                      <Icon size={15} aria-hidden="true" />
                      {providerLabel(p)}
                    </button>
                  );
                })}
              </div>
            )}

            {selected === "paypal" ? (
              <PayPalButton planId={planId} />
            ) : selected === "multicaixa" ? (
              <MulticaixaForm planId={planId} />
            ) : selected === "stripe" ? (
              <StripeButton planId={planId} sessionId={stripeSessionId} />
            ) : null}
          </div>
        ) : (
          <ProofForm
            planId={planId}
            subscriptionId={subscriptionId}
            userId={userId}
          />
        )}
      </div>
    </section>
  );
}
