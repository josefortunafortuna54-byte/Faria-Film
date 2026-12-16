"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { confirmStripePayment, startStripePayment } from "@/lib/actions/payments";

export function StripeButton({
  planId,
  sessionId,
}: {
  planId: string;
  sessionId: string | null;
}) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();
  const [redirecting, setRedirecting] = useState(false);
  const [confirming, setConfirming] = useState(Boolean(sessionId));
  const confirmedRef = useRef(false);

  useEffect(() => {
    if (!sessionId || confirmedRef.current) return;
    confirmedRef.current = true;

    let cancelled = false;
    (async () => {
      const result = await confirmStripePayment({ sessionId, locale });
      if (cancelled) return;
      if (!result.ok) {
        setConfirming(false);
        toast.error(result.error);
        return;
      }
      toast.success(dict.checkout.paymentSuccess);
      router.push(localePath(locale, "/perfil"));
    })();

    return () => {
      cancelled = true;
    };
  }, [sessionId, locale, dict, router]);

  if (confirming) {
    return (
      <div className="rounded-2xl border border-white/10 bg-ink-900/60 p-6">
        <h2 className="text-base font-semibold text-white">Stripe</h2>
        <p className="mt-4 text-sm text-mist-400">
          {dict.checkout.checkingPayment}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-ink-900/60 p-6">
      <h2 className="text-base font-semibold text-white">Stripe</h2>
      <p className="mt-2 text-sm text-mist-400">{dict.checkout.stripeInfo}</p>

      <button
        type="button"
        disabled={redirecting}
        onClick={async () => {
          setRedirecting(true);
          try {
            const result = await startStripePayment({ planId, locale });
            if (!result.ok) {
              toast.error(result.error);
              setRedirecting(false);
              return;
            }
            window.location.href = result.data.url;
          } catch {
            toast.error(dict.auth.genericError);
            setRedirecting(false);
          }
        }}
        className="mt-4 w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-400 disabled:opacity-60"
      >
        {redirecting
          ? dict.checkout.stripeRedirecting
          : dict.checkout.payStripe}
      </button>
    </div>
  );
}
