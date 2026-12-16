"use client";

import { useState } from "react";
import { useDict } from "@/i18n/LocaleProvider";
import { onlineProvidersForPlan, type OnlineProvider } from "@/lib/payments/rules";
import type { Currency } from "@/types/database";
import { MulticaixaForm } from "./multicaixa-form";
import { PayPalButton } from "./paypal-button";
import { ProofForm } from "./proof-form";
import { StripeButton } from "./stripe-button";

export function CheckoutPanel({
  planId,
  subscriptionId,
  userId,
  currency,
  paypalEnabled,
  multicaixaEnabled,
  stripeEnabled,
  stripeSessionId,
}: {
  planId: string;
  subscriptionId: string | null;
  userId: string;
  currency: Currency;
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
  const selected = provider && available.includes(provider) ? provider : available[0] ?? null;

  if (!onlineReady) {
    return (
      <ProofForm
        planId={planId}
        subscriptionId={subscriptionId}
        userId={userId}
      />
    );
  }

  const tabClass = (active: boolean) =>
    active
      ? "rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-white"
      : "rounded-xl px-4 py-2.5 text-sm font-semibold text-mist-400 transition-colors hover:text-white";

  const providerLabel = (p: OnlineProvider) =>
    p === "paypal"
      ? "PayPal"
      : p === "stripe"
        ? "Stripe"
        : dict.checkout.methodMulticaixa;

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        aria-label={dict.checkout.title}
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-ink-900/60 p-1.5"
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

      {tab === "online" ? (
        <div className="flex flex-col gap-4">
          {available.length > 1 && (
            <div
              role="radiogroup"
              aria-label={dict.checkout.method}
              className="flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-ink-900/60 p-1.5"
            >
              {available.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={selected === p}
                  onClick={() => setProvider(p)}
                  className={
                    selected === p
                      ? "rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white"
                      : "rounded-xl px-4 py-2.5 text-sm font-semibold text-mist-400 transition-colors hover:text-white"
                  }
                >
                  {providerLabel(p)}
                </button>
              ))}
            </div>
          )}

          {selected === "paypal" ? (
            <PayPalButton planId={planId} />
          ) : selected === "multicaixa" ? (
            <MulticaixaForm planId={planId} />
          ) : selected === "stripe" ? (
            <StripeButton
              planId={planId}
              sessionId={stripeSessionId}
            />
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
  );
}
