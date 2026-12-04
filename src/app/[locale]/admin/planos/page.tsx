import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { listAdminPlans } from "@/lib/admin-data";
import type { Plan } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { AdminErrorState } from "@/components/admin/admin-error";
import { PlansManager } from "./components/plans-manager";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.plans };
}

export default async function AdminPlansPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let plans: Plan[] = [];
  let failed = false;
  try {
    const supabase = await createClient();
    plans = await listAdminPlans(supabase);
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader title={dict.admin.plans} />
      {failed ? <AdminErrorState /> : <PlansManager plans={plans} />}
    </div>
  );
}
