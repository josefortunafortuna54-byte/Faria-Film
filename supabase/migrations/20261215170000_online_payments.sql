-- Pagamentos online (PayPal / Multicaixa Express via ProxyPay OPG).
-- Apenas o service role escreve (webhooks/round-trips); utilizadores apenas leem.
create table if not exists public.online_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete restrict,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  provider text not null check (provider in ('paypal', 'multicaixa')),
  provider_ref text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null check (currency in ('AOA', 'USD')),
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'failed', 'expired')),
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_ref)
);

alter table public.online_payments enable row level security;

drop trigger if exists online_payments_set_updated_at on public.online_payments;
create trigger online_payments_set_updated_at
  before update on public.online_payments
  for each row execute function public.set_updated_at();

drop policy if exists "online_payments_select_own_or_admin" on public.online_payments;
create policy "online_payments_select_own_or_admin"
  on public.online_payments for select
  using (user_id = auth.uid() or public.is_admin());

create index if not exists online_payments_user_id_idx
  on public.online_payments (user_id, created_at desc);

create index if not exists online_payments_subscription_id_idx
  on public.online_payments (subscription_id);
