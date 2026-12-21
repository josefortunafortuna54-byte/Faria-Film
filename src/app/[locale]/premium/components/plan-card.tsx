import { Check, Crown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/format";
import { subscribeToPlan } from "@/lib/actions/premium";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import type { Plan } from "@/types/database";

export function PlanCard({
  plan,
  locale,
  dict,
  isCurrent,
}: {
  plan: Plan;
  locale: Locale;
  dict: Dictionary;
  isCurrent: boolean;
}) {
  return (
    <article
      className={
        plan.is_most_popular
          ? "relative flex flex-col rounded-2xl border border-gold-400/40 bg-ink-900/80 p-6 shadow-[0_16px_48px_-24px_rgba(251,191,36,0.35)]"
          : "flex flex-col rounded-2xl border border-white/10 bg-ink-900/60 p-6"
      }
    >
      {plan.is_most_popular && (
        <span className="absolute -top-3 left-6">
          <Badge tone="warning">{dict.premium.mostPopular}</Badge>
        </span>
      )}

      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-bold text-white">{plan.name}</h3>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
          <Crown size={18} aria-hidden="true" />
        </span>
      </div>

      {plan.description && (
        <p className="mt-2 text-sm leading-relaxed text-mist-400">
          {plan.description}
        </p>
      )}

      <p className="mt-5 text-3xl font-black tracking-tight text-white">
        {formatMoney(plan.price, plan.currency)}
      </p>

      <p className="mt-1 flex items-center gap-2 text-sm text-mist-400">
        <span>
          {dict.premium.duration}: {plan.duration_days}{" "}
          {plan.duration_days === 1 ? dict.premium.day : dict.premium.days}
        </span>
      </p>

      {plan.features.length > 0 && (
        <div className="mt-5 border-t border-white/5 pt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-mist-500">
            {dict.premium.features}
          </p>
          <ul className="flex flex-col gap-2.5">
            {plan.features.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2 text-sm text-mist-300"
              >
                <Check
                  size={15}
                  className="mt-0.5 shrink-0 text-success-400"
                  aria-hidden="true"
                />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      )}

      <form action={subscribeToPlan} className="mt-6 pt-1">
        <input type="hidden" name="planId" value={plan.id} />
        <input type="hidden" name="locale" value={locale} />
        <Button
          type="submit"
          className="w-full"
          variant={plan.is_most_popular ? "primary" : "outline"}
          disabled={isCurrent}
        >
          {isCurrent ? dict.premium.currentPlan : dict.premium.subscribe}
        </Button>
      </form>
    </article>
  );
}
