-- Stripe passa a ser um provedor online válido (Checkout hostado, AOA e USD).
alter table public.online_payments drop constraint if exists online_payments_provider_check;
alter table public.online_payments add constraint online_payments_provider_check
  check (provider in ('paypal', 'multicaixa', 'stripe'));
