"use client";

import { Wallet } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  PayPalOneTimePaymentButton,
  PayPalProvider,
  type OnApproveDataOneTimePayments,
} from "@paypal/react-paypal-js/sdk-v6";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import {
  capturePaypalPayment,
  startPaypalPayment,
} from "@/lib/actions/payments";
import { MethodHeader } from "./method-header";

export function PayPalButton({ planId }: { planId: string }) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();

  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const environment: "sandbox" | "production" =
    process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT === "production"
      ? "production"
      : "sandbox";

  if (!clientId) {
    return (
      <div className="flex flex-col gap-4">
        <MethodHeader icon={Wallet} title="PayPal" />
        <p className="text-sm text-mist-400">{dict.checkout.onlineUnavailable}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <MethodHeader
        icon={Wallet}
        title="PayPal"
        description={dict.checkout.paypalInfo}
      />

      <div>
        <PayPalProvider
          clientId={clientId}
          environment={environment}
          components={["paypal-payments"]}
          pageType="checkout"
        >
          <PayPalOneTimePaymentButton
            createOrder={async () => {
              const result = await startPaypalPayment({ planId, locale });
              if (!result.ok) {
                toast.error(result.error);
                throw new Error(result.error);
              }
              return { orderId: result.data.orderId };
            }}
            onApprove={async ({ orderId }: OnApproveDataOneTimePayments) => {
              try {
                const result = await capturePaypalPayment({ orderId, locale });
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success(dict.checkout.paymentSuccess);
                router.push(localePath(locale, "/perfil"));
              } catch {
                toast.error(dict.auth.genericError);
              }
            }}
            presentationMode="auto"
          />
        </PayPalProvider>
      </div>
    </div>
  );
}
