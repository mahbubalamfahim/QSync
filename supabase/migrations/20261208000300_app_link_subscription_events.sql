-- AppLink Subscription Event Inbox
-- Fingerprint: SHA-256 of subscriberId|status|timeStamp (deterministic deduplication)
-- This migration adds fingerprint column and unique constraint to existing table.

-- Enable pgcrypto extension for SHA-256
create extension if not exists pgcrypto;

-- Add fingerprint column (nullable first, then make NOT NULL)
alter table public.app_link_subscription_events
add column if not exists fingerprint text;

-- Backfill fingerprint for existing rows using SHA-256(subscriberId|status|created_at)
update public.app_link_subscription_events
set fingerprint = encode(digest(subscriber_id || status || to_char(created_at, 'YYYY-MM-DD HH24:MI:SS.MS'), 'sha256'), 'hex');

-- Make fingerprint NOT NULL
alter table public.app_link_subscription_events
alter column fingerprint set not null;

-- Create unique index on fingerprint for idempotent deduplication
create unique index if not exists uq_app_link_subscription_events_fingerprint
on public.app_link_subscription_events (fingerprint);