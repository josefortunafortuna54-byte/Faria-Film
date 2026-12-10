import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookOpen,
  Clapperboard,
  CreditCard,
  Film,
  Inbox,
  Layers,
  PenLine,
  Plus,
  Receipt,
  Scissors,
  Tags,
  Tv,
  Users,
} from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { createClient } from "@/lib/supabase/server";
import {
  getAdminStats,
  getRecentMovies,
  getRecentPayments,
  getRecentSubscriptions,
  type AdminStats,
  type AdminSubscription,
} from "@/lib/admin-data";
import type { Movie, PaymentProof } from "@/types/database";
import { formatDate, formatMoney } from "@/lib/format";
import { PageHeader, AdminCard } from "@/components/admin/page-header";
import {
  PaymentStatusBadge,
  StatusBadge,
  SubscriptionStatusBadge,
} from "@/components/admin/badges";
import { AdminErrorState } from "@/components/admin/admin-error";
import { publicCoverUrl } from "@/lib/storage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return { title: dict.admin.dashboard };
}

type DashboardData = {
  stats: AdminStats;
  movies: Movie[];
  payments: PaymentProof[];
  subscriptions: AdminSubscription[];
};

async function loadData(): Promise<DashboardData> {
  const supabase = await createClient();
  const [stats, movies, payments, subscriptions] = await Promise.all([
    getAdminStats(supabase),
    getRecentMovies(supabase, 6),
    getRecentPayments(supabase, 6),
    getRecentSubscriptions(supabase, 6),
  ]);
  return { stats, movies, payments, subscriptions };
}

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);

  let data: DashboardData | null = null;
  try {
    data = await loadData();
  } catch {
    data = null;
  }

  const paymentLabels = {
    pending: dict.admin.statePending,
    approved: dict.admin.stateApproved,
    rejected: dict.admin.stateRejected,
  };
  const subscriptionLabels = {
    pending: dict.admin.statePending,
    active: dict.admin.stateActive,
    expired: dict.admin.stateExpired,
    rejected: dict.admin.stateRejected,
    cancelled: dict.admin.stateCancelled,
  };
  const statusLabels = { published: dict.admin.published, draft: dict.admin.draft };

  const quickActions = [
    { label: dict.admin.newMovie, href: "/admin/filmes/novo?tipo=film", Icon: Film },
    {
      label: dict.admin.newDocumentary,
      href: "/admin/filmes/novo?tipo=documentary",
      Icon: Clapperboard,
    },
    {
      label: dict.admin.newShort,
      href: "/admin/filmes/novo?tipo=short",
      Icon: Scissors,
    },
    { label: dict.admin.newSeries, href: "/admin/series/novo", Icon: Tv },
    { label: dict.admin.newBook, href: "/admin/livros/novo", Icon: BookOpen },
    { label: dict.admin.newAuthor, href: "/admin/autores/novo", Icon: PenLine },
    { label: dict.admin.newGenre, href: "/admin/generos", Icon: Tags },
    { label: dict.admin.newPlan, href: "/admin/planos", Icon: Layers },
  ];

  return (
    <div>
      <PageHeader title={dict.admin.dashboard} description={dict.admin.title} />

      {!data ? (
        <AdminErrorState />
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-label={dict.admin.stats}>
            <h2 className="mb-3 text-lg font-bold text-white">{dict.admin.stats}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard
                label={dict.admin.totalUsers}
                value={data.stats.profiles}
                Icon={Users}
              />
              <StatCard
                label={dict.admin.totalMovies}
                value={data.stats.movies}
                Icon={Film}
              />
              <StatCard
                label={dict.admin.totalSeries}
                value={data.stats.series}
                Icon={Tv}
              />
              <StatCard
                label={dict.admin.totalBooks}
                value={data.stats.books}
                Icon={BookOpen}
              />
              <StatCard
                label={dict.admin.authors}
                value={data.stats.authors}
                Icon={PenLine}
              />
              <StatCard
                label={dict.admin.genres}
                value={data.stats.genres}
                Icon={Tags}
              />
              <StatCard
                label={dict.admin.plans}
                value={data.stats.plans}
                Icon={Layers}
              />
              <StatCard
                label={dict.admin.pendingPayments}
                value={data.stats.pendingPayments}
                Icon={Receipt}
                highlight
              />
              <StatCard
                label={dict.admin.pendingSubmissions}
                value={data.stats.pendingSubmissions}
                Icon={Inbox}
                highlight
              />
              <StatCard
                label={dict.admin.activeSubscriptions}
                value={data.stats.activeSubscriptions}
                Icon={CreditCard}
              />
            </div>
          </section>

          <section aria-label={dict.admin.quickActions}>
            <h2 className="mb-3 text-lg font-bold text-white">
              {dict.admin.quickActions}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {quickActions.map(({ label, href, Icon }) => (
                <Link
                  key={href}
                  href={localePath(locale, href)}
                  className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-ink-900/60 px-5 py-4 transition-colors hover:border-brand-500/50 hover:bg-ink-800"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-400 group-hover:bg-brand-500 group-hover:text-white">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-white">{label}</span>
                  <Plus
                    size={15}
                    className="ml-auto text-mist-500 group-hover:text-white"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            <AdminCard>
              <SectionTitle
                title={dict.admin.recentMovies}
                href={localePath(locale, "/admin/filmes")}
                seeAll={dict.common.seeAll}
              />
              {data.movies.length === 0 ? (
                <p className="text-sm text-mist-500">{dict.admin.noRecords}</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {data.movies.map((movie) => (
                    <li key={movie.id} className="flex items-center gap-3">
                      <span className="size-10 shrink-0 overflow-hidden rounded-lg bg-ink-700">
                        {publicCoverUrl(movie.poster_path) && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={publicCoverUrl(movie.poster_path) ?? ""}
                            alt=""
                            className="size-full object-cover"
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-white">
                          {movie.title}
                        </span>
                        <span className="text-xs text-mist-500">
                          {movie.release_year ?? "—"}
                        </span>
                      </span>
                      <StatusBadge status={movie.status} labels={statusLabels} />
                    </li>
                  ))}
                </ul>
              )}
            </AdminCard>

            <AdminCard>
              <SectionTitle
                title={dict.admin.recentPayments}
                href={localePath(locale, "/admin/pagamentos")}
                seeAll={dict.common.seeAll}
              />
              {data.payments.length === 0 ? (
                <p className="text-sm text-mist-500">{dict.admin.noRecords}</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {data.payments.map((payment) => (
                    <li key={payment.id} className="flex items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-white">
                          {payment.profiles?.display_name ?? dict.admin.user}
                        </span>
                        <span className="text-xs text-mist-500">
                          {payment.plans?.name ?? "—"} ·{" "}
                          {formatMoney(payment.amount, payment.currency)}
                        </span>
                      </span>
                      <PaymentStatusBadge
                        status={payment.status}
                        labels={paymentLabels}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </AdminCard>

            <AdminCard>
              <SectionTitle
                title={dict.admin.recentSubscriptions}
                href={localePath(locale, "/admin/subscricoes")}
                seeAll={dict.common.seeAll}
              />
              {data.subscriptions.length === 0 ? (
                <p className="text-sm text-mist-500">{dict.admin.noRecords}</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {data.subscriptions.map((subscription) => (
                    <li key={subscription.id} className="flex items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-white">
                          {subscription.profiles?.display_name ?? dict.admin.user}
                        </span>
                        <span className="text-xs text-mist-500">
                          {subscription.plans?.name ?? "—"}
                          {subscription.expires_at
                            ? ` · ${formatDate(subscription.expires_at, locale)}`
                            : ""}
                        </span>
                      </span>
                      <SubscriptionStatusBadge
                        status={subscription.status}
                        labels={subscriptionLabels}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </AdminCard>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  Icon,
  highlight,
}: {
  label: string;
  value: number;
  Icon: typeof Users;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-ink-900/60 p-5">
      <span
        className={
          highlight
            ? "flex size-11 shrink-0 items-center justify-center rounded-xl bg-gold-400/15 text-gold-400"
            : "flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-400"
        }
      >
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-xs font-semibold uppercase tracking-wide text-mist-500">
          {label}
        </span>
        <span className="block text-2xl font-black text-white">{value}</span>
      </span>
    </div>
  );
}

function SectionTitle({
  title,
  href,
  seeAll,
}: {
  title: string;
  href: string;
  seeAll: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-base font-bold text-white">{title}</h2>
      <Link
        href={href}
        className="text-xs font-semibold text-brand-400 transition-colors hover:text-white"
      >
        {seeAll}
      </Link>
    </div>
  );
}
