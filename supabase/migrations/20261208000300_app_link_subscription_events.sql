-- QSync: AppLink Subscription Event Inbox
-- Creates the table from scratch (idempotent).
-- Required columns match src/lib/applink/notification.mjs upsert payload.

create table if not exists public.app_link_subscription_events (
  id uuid primary key default gen_random_uuid(),
  subscriber_id text not null,
  status text not null,
  payload jsonb not null,
  fingerprint text not null,
  created_at timestamptz not null default now()
);

-- Unique index on fingerprint for idempotent upsert dedup (ignoreDuplicates: true)
create unique index if not exists uq_app_link_subscription_events_fingerprint
on public.app_link_subscription_events (fingerprint);

-- Enable RLS. No policies granted to anon or authenticated:
-- client-side access is fully denied. Writes happen only via service-role client.
alter table public.app_link_subscription_events enable row level security;
