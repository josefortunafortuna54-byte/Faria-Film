import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import {
  listAdminProfiles,
  listSubscriptionsForUsers,
  type AdminSubscription,
} from "@/lib/admin-data";
import type { Profile } from "@/types/database";
import { PageHeader } from "@/components/admin/page-header";
import { SearchBar } from "@/components/admin/search-bar";
import { AdminErrorState } from "@/components/admin/admin-error";
import { UsersTable } from "./components/users-table";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.users };
}

export default async function AdminUsersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  const { q } = await searchParams;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let profiles: Profile[] = [];
  let subscriptions: AdminSubscription[] = [];
  let currentUserId = "";
  let failed = false;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    currentUserId = user?.id ?? "";

    profiles = await listAdminProfiles(supabase, { q: q?.trim() || undefined });
    subscriptions = await listSubscriptionsForUsers(
      supabase,
      profiles.map((profile) => profile.id),
    );
  } catch {
    failed = true;
  }

  return (
    <div>
      <PageHeader title={dict.admin.users} />

      <div className="mb-5">
        <SearchBar placeholder={dict.admin.searchUsers} />
      </div>

      {failed ? (
        <AdminErrorState />
      ) : (
        <UsersTable
          profiles={profiles}
          subscriptions={subscriptions}
          currentUserId={currentUserId}
          locale={locale}
        />
      )}
    </div>
  );
}
