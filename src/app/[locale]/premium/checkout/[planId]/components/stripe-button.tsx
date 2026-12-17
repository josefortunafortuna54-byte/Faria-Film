"use client";

import { useEffect, useRef, useState } from "react";
import { CreditCard } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import { confirmStripePayment, startStripePayment } from "@/lib/actions/payments";
import { MethodHeader } from "./method-header";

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
      <div className="flex flex-col gap-4">
        <MethodHeader
          icon={CreditCard}
          title="Stripe"
          description={dict.checkout.stripeInfo}
        />
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-gold-400/30 bg-gold-400/10 p-4 text-sm font-medium text-gold-400"
        >
          {dict.checkout.checkingPayment}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <MethodHeader
        icon={CreditCard}
        title="Stripe"
        description={dict.checkout.stripeInfo}
      />

      <Button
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
        className="w-full"
      >
        <CreditCard size={16} aria-hidden="true" />
        {redirecting ? dict.checkout.stripeRedirecting : dict.checkout.payStripe}
      </Button>
    </div>
  );
}
