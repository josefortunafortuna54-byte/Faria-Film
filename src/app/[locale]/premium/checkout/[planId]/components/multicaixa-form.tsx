"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useDict, useLocale, localePath } from "@/i18n/LocaleProvider";
import {
  getMulticaixaPaymentStatus,
  startMulticaixaPayment,
} from "@/lib/actions/payments";
import { isValidAngolanMobile, normalizeMobile } from "@/lib/payments/rules";

const POLL_INTERVAL_MS = 4000;
const MAX_POLLS = 45; // ~3 minutos

type Phase = "idle" | "creating" | "waiting";

export function MulticaixaForm({ planId }: { planId: string }) {
  const dict = useDict();
  const locale = useLocale();
  const router = useRouter();

  const [mobile, setMobile] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  const stoppedRef = useRef(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }

  useEffect(() => {
    stoppedRef.current = false;
    return () => {
      stoppedRef.current = true;
      stopPolling();
    };
  }, []);

  function startPolling(transactionId: string) {
    let attempts = 0;
    stopPolling();
    pollRef.current = setInterval(async () => {
      attempts += 1;
      if (stoppedRef.current) return;
      if (attempts > MAX_POLLS) {
        stopPolling();
        setPhase("idle");
        setTimedOut(true);
        return;
      }
      try {
        const result = await getMulticaixaPaymentStatus({
          transactionId,
          locale,
        });
        if (stoppedRef.current) return;
        if (!result.ok) {
          stopPolling();
          setPhase("idle");
          setError(result.error);
          return;
        }
        if (result.data.status === "accepted") {
          stopPolling();
          setPhase("idle");
          toast.success(dict.checkout.paymentSuccess);
          router.push(localePath(locale, "/perfil"));
          return;
        }
        if (result.data.status === "rejected") {
          stopPolling();
          setPhase("idle");
          setError(dict.checkout.paymentFailed);
          toast.error(dict.checkout.paymentFailed);
        }
      } catch {
        // Falha de rede: tenta novamente na próxima ronda.
      }
    }, POLL_INTERVAL_MS);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setTimedOut(false);

    if (!isValidAngolanMobile(mobile)) {
      setError(dict.checkout.invalidPhone);
      return;
    }

    setPhase("creating");
    try {
      const result = await startMulticaixaPayment({
        planId,
        mobile: normalizeMobile(mobile),
        locale,
      });
      if (!result.ok) {
        setPhase("idle");
        setError(result.error);
        toast.error(result.error);
        return;
      }
      setPhase("waiting");
      startPolling(result.data.transactionId);
    } catch {
      setPhase("idle");
      setError(dict.auth.genericError);
      toast.error(dict.auth.genericError);
    }
  }

  const waiting = phase === "waiting";
  const busy = phase === "creating" || waiting;

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-ink-900/60 p-6"
    >
      <div className="flex items-center gap-2">
        <Smartphone size={17} className="text-brand-400" aria-hidden="true" />
        <h2 className="text-base font-semibold text-white">
          {dict.checkout.methodMulticaixa}
        </h2>
      </div>

      <div>
        <Label htmlFor="mobile">{dict.checkout.phoneLabel}</Label>
        <Input
          id="mobile"
          name="mobile"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={20}
          required
          disabled={busy}
          value={mobile}
          onChange={(event) => setMobile(event.target.value)}
          placeholder={dict.checkout.phonePlaceholder}
        />
      </div>

      {waiting && (
        <div
          role="status"
          className="rounded-xl border border-gold-400/30 bg-gold-400/10 p-3 text-sm text-mist-300"
        >
          <p className="font-semibold text-gold-400">
            {dict.checkout.waitingApproval}
          </p>
          <p className="mt-1">{dict.checkout.checkingPayment}</p>
        </div>
      )}

      {timedOut && (
        <p role="alert" className="text-sm text-gold-400">
          {dict.checkout.paymentTimeout}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-brand-400">
          {error}
        </p>
      )}

      <Button type="submit" disabled={busy} className="w-full">
        {phase === "creating"
          ? dict.checkout.checkingPayment
          : waiting
            ? dict.checkout.waitingApproval
            : dict.checkout.payNow}
      </Button>
    </form>
  );
}
