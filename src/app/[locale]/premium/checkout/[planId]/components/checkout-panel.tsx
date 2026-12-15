"use client";

import { useState } from "react";
import { useDict } from "@/i18n/LocaleProvider";
import { onlineProviderForPlan } from "@/lib/payments/rules";
import type { Currency } from "@/types/database";
import { MulticaixaForm } from "./multicaixa-form";
import { PayPalButton } from "./paypal-button";
import { ProofForm } from "./proof-form";

export function CheckoutPanel({
  planId,
  subscriptionId,
  userId,
  currency,
  paypalEnabled,
  multicaixaEnabled,
}: {
  planId: string;
  subscriptionId: string | null;
  userId: string;
  currency: Currency;
  paypalEnabled: boolean;
  multicaixaEnabled: boolean;
}) {
  const dict = useDict();
  const provider = onlineProviderForPlan({ currency });
  const onlineReady =
    provider === "paypal"
      ? paypalEnabled
      : provider === "multicaixa"
        ? multicaixaEnabled
        : false;

  const [tab, setTab] = useState<"online" | "manual">(
    onlineReady ? "online" : "manual",
  );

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
        provider === "paypal" ? (
          <PayPalButton planId={planId} />
        ) : provider === "multicaixa" ? (
          <MulticaixaForm planId={planId} />
        ) : null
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
