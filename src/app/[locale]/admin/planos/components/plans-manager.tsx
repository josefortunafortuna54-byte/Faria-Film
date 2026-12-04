"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Crown, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { Plan } from "@/types/database";
import type { PlanPayload } from "@/lib/actions/admin/types";
import { deletePlan, savePlan } from "@/lib/actions/admin/billing";
import { useDict } from "@/i18n/LocaleProvider";
import { actionMessage } from "@/components/admin/messages";
import { formatMoney } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { AdminCard } from "@/components/admin/page-header";
import { Field, Select, ToggleRow } from "@/components/admin/fields";
import { Table, TH, TD, TR } from "@/components/admin/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/state";

const planSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().max(2000),
  price: z
    .string()
    .refine((v) => v !== "" && !Number.isNaN(+v) && +v >= 0 && +v <= 999999999),
  currency: z.enum(["AOA", "USD"]),
  durationDays: z.string().refine((v) => /^\d+$/.test(v) && +v >= 1 && +v <= 3650),
  features: z.array(z.string().max(500)).max(50),
  isActive: z.boolean(),
  isMostPopular: z.boolean(),
  sortOrder: z.string().refine((v) => /^\d+$/.test(v) && +v >= 0 && +v <= 100000),
});

type Draft = {
  id?: string;
  name: string;
  description: string;
  price: string;
  currency: "AOA" | "USD";
  durationDays: string;
  featuresText: string;
  isActive: boolean;
  isMostPopular: boolean;
  sortOrder: string;
};

function draftFrom(plan: Plan | null): Draft {
  return {
    id: plan?.id,
    name: plan?.name ?? "",
    description: plan?.description ?? "",
    price: plan ? String(plan.price) : "",
    currency: plan?.currency ?? "AOA",
    durationDays: plan ? String(plan.duration_days) : "30",
    featuresText: plan?.features.join("\n") ?? "",
    isActive: plan?.is_active ?? true,
    isMostPopular: plan?.is_most_popular ?? false,
    sortOrder: plan ? String(plan.sort_order) : "0",
  };
}

export function PlansManager({ plans }: { plans: Plan[] }) {
  const dict = useDict();
  const router = useRouter();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!draft) return;

    const features = draft.featuresText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const parsed = planSchema.safeParse({
      name: draft.name,
      description: draft.description,
      price: draft.price,
      currency: draft.currency,
      durationDays: draft.durationDays,
      features,
      isActive: draft.isActive,
      isMostPopular: draft.isMostPopular,
      sortOrder: draft.sortOrder,
    });
    if (!parsed.success) {
      setError(dict.admin.validationError);
      return;
    }

    const payload: PlanPayload = {
      id: draft.id,
      name: parsed.data.name,
      description: parsed.data.description.trim() || null,
      price: Number(parsed.data.price),
      currency: parsed.data.currency,
      duration_days: Number(parsed.data.durationDays),
      features: parsed.data.features,
      is_active: parsed.data.isActive,
      is_most_popular: parsed.data.isMostPopular,
      sort_order: Number(parsed.data.sortOrder),
    };

    setPending(true);
    try {
      const result = await savePlan(payload);
      if (!result.ok) {
        const message = actionMessage(result, dict);
        setError(message);
        toast.error(message);
        return;
      }
      toast.success(draft.id ? dict.admin.saveSuccess : dict.admin.createSuccess);
      setDraft(null);
      router.refresh();
    } catch {
      setError(dict.admin.errorSave);
      toast.error(dict.admin.errorSave);
    } finally {
      setPending(false);
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm(dict.admin.confirmDelete)) return;
    const result = await deletePlan(id);
    if (!result.ok) {
      toast.error(actionMessage(result, dict, dict.admin.planInUse));
      return;
    }
    toast.success(dict.admin.deleteSuccess);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminCard className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">{dict.admin.plans}</h2>
          {!draft && (
            <Button type="button" size="sm" onClick={() => setDraft(draftFrom(null))}>
              <Plus size={15} aria-hidden="true" />
              {dict.admin.newPlan}
            </Button>
          )}
        </div>

        {draft && (
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <p className="text-sm font-semibold text-white">
              {draft.id ? dict.admin.editPlan : dict.admin.newPlan}
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={dict.admin.name} htmlFor="plan_name">
                <Input
                  id="plan_name"
                  required
                  maxLength={200}
                  value={draft.name}
                  onChange={(e) => update("name", e.target.value)}
                />
              </Field>
              <Field label={dict.admin.description} htmlFor="plan_description">
                <Input
                  id="plan_description"
                  maxLength={2000}
                  value={draft.description}
                  onChange={(e) => update("description", e.target.value)}
                />
              </Field>
              <Field label={dict.admin.price} htmlFor="plan_price">
                <Input
                  id="plan_price"
                  type="number"
                  min={0}
                  step={0.01}
                  required
                  value={draft.price}
                  onChange={(e) => update("price", e.target.value)}
                />
              </Field>
              <Field label={dict.admin.currency} htmlFor="plan_currency">
                <Select
                  id="plan_currency"
                  value={draft.currency}
                  onChange={(e) =>
                    update("currency", e.target.value as Draft["currency"])
                  }
                >
                  <option value="AOA">AOA</option>
                  <option value="USD">USD</option>
                </Select>
              </Field>
              <Field label={dict.admin.durationDays} htmlFor="plan_duration">
                <Input
                  id="plan_duration"
                  inputMode="numeric"
                  required
                  value={draft.durationDays}
                  onChange={(e) => update("durationDays", e.target.value)}
                />
              </Field>
              <Field label={dict.admin.sortOrder} htmlFor="plan_sort">
                <Input
                  id="plan_sort"
                  inputMode="numeric"
                  required
                  value={draft.sortOrder}
                  onChange={(e) => update("sortOrder", e.target.value)}
                />
              </Field>
            </div>
            <Field
              label={dict.admin.features}
              htmlFor="plan_features"
              hint={dict.admin.featuresHint}
            >
              <Textarea
                id="plan_features"
                rows={5}
                value={draft.featuresText}
                onChange={(e) => update("featuresText", e.target.value)}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <ToggleRow
                label={dict.admin.active}
                checked={draft.isActive}
                onChange={(checked) => update("isActive", checked)}
              />
              <ToggleRow
                label={dict.admin.mostPopular}
                checked={draft.isMostPopular}
                onChange={(checked) => update("isMostPopular", checked)}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-brand-400">
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <Button type="submit" size="sm" disabled={pending}>
                <Save size={14} aria-hidden="true" />
                {pending ? dict.common.loading : dict.common.save}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setDraft(null)}
              >
                <X size={14} aria-hidden="true" />
                {dict.common.cancel}
              </Button>
            </div>
          </form>
        )}
      </AdminCard>

      {plans.length === 0 ? (
        <EmptyState
          title={dict.admin.noRecords}
          description={dict.admin.noRecordsDescription}
          action={
            !draft ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setDraft(draftFrom(null))}
              >
                <Plus size={15} aria-hidden="true" />
                {dict.admin.newPlan}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <TH>{dict.admin.name}</TH>
              <TH>{dict.admin.price}</TH>
              <TH>{dict.admin.durationDays}</TH>
              <TH>{dict.admin.sortOrder}</TH>
              <TH>{dict.admin.status}</TH>
              <TH className="text-right">{dict.admin.action}</TH>
            </tr>
          </thead>
          <tbody>
            {plans.map((plan) => (
              <TR key={plan.id}>
                <TD>
                  <span className="flex items-center gap-2">
                    <span className="font-semibold text-white">{plan.name}</span>
                    {plan.is_most_popular && (
                      <Badge tone="warning">
                        <Crown size={10} className="mr-1" aria-hidden="true" />
                        {dict.admin.mostPopular}
                      </Badge>
                    )}
                  </span>
                  {plan.description && (
                    <span className="block max-w-64 truncate text-xs text-mist-500">
                      {plan.description}
                    </span>
                  )}
                </TD>
                <TD className="whitespace-nowrap font-semibold text-white">
                  {formatMoney(plan.price, plan.currency)}
                </TD>
                <TD>{plan.duration_days}</TD>
                <TD>{plan.sort_order}</TD>
                <TD>
                  <Badge tone={plan.is_active ? "success" : "neutral"}>
                    {plan.is_active ? dict.admin.active : dict.admin.inactive}
                  </Badge>
                </TD>
                <TD>
                  <span className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      aria-label={dict.common.edit}
                      onClick={() => setDraft(draftFrom(plan))}
                      className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-white/30 hover:text-white"
                    >
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={dict.common.delete}
                      onClick={() => onDelete(plan.id)}
                      className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-mist-300 transition-colors hover:border-brand-500/50 hover:text-brand-400"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </span>
                </TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
