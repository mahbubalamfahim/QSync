-- QSync Phase 1: Core Schema, Constraints, Status State Machine & Atomic RPCs
-- Scope: Diagnostic Centres MVP (Walk-in Queue only for active today's session)

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- 1. Domain Enums
-- ---------------------------------------------------------------------------
create type public.organization_category as enum ('diagnostic_centre');

create type public.member_role as enum ('org_admin', 'counter_staff');

create type public.service_type as enum (
  'blood_test',
  'xray',
  'ultrasound',
  'ecg',
  'pathology',
  'mri_ct',
  'general_diagnostics'
);

create type public.queue_mode as enum ('walk_in', 'fixed_appointment');

create type public.counter_status as enum ('online', 'standby', 'offline');

create type public.queue_congestion_status as enum ('normal', 'moderate', 'busy', 'paused');

create type public.token_status as enum (
  'waiting',
  'called',
  'serving',
  'held',
  'completed',
  'skipped',
  'cancelled'
);

create type public.queue_action_type as enum (
  'booked',
  'called',
  'serving_started',
  'completed',
  'skipped',
  'held',
  'recalled',
  'cancelled',
  'counter_status_changed'
);

create type public.notification_type as enum (
  'booking_confirmed',
  'two_ahead',
  'token_called',
  'token_held',
  'token_skipped',
  'announcement'
);

-- ---------------------------------------------------------------------------
-- 2. Utility Trigger Functions
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.current_dhaka_date()
returns date
language sql
stable
set search_path = ''
as $$
  select (timezone('Asia/Dhaka', now()))::date;
$$;

-- ---------------------------------------------------------------------------
-- 3. Core Tables
-- ---------------------------------------------------------------------------

-- Customer & staff user profile (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  email text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'bn')),
  large_text_mode boolean not null default false,
  low_data_mode boolean not null default false,
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Family profiles (optional visitor label for walk-in booking; no national IDs stored)
create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 100),
  relationship text not null check (char_length(trim(relationship)) between 1 and 50),
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_family_members_profile_id on public.family_members(profile_id);

-- Diagnostic centres
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  org_code text not null unique check (org_code ~ '^[A-Z0-9-]{3,32}$'),
  name text not null check (char_length(trim(name)) between 2 and 140),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  category public.organization_category not null default 'diagnostic_centre',
  address text not null,
  area text not null,
  city text not null default 'Dhaka',
  latitude double precision,
  longitude double precision,
  opening_hours jsonb not null default '{"open": "08:00", "close": "20:00", "timezone": "Asia/Dhaka"}'::jsonb,
  is_demo boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_organizations_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

-- Organization members & roles (RBAC source of truth)
create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (organization_id, user_id)
);

create index idx_org_members_user_id on public.organization_members(user_id) where is_active = true;
create index idx_org_members_org_id on public.organization_members(organization_id) where is_active = true;

create trigger trg_org_members_updated_at
  before update on public.organization_members
  for each row execute function public.set_updated_at();

-- Diagnostic services offered by an organization
create table public.services (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  service_type public.service_type not null,
  name text not null check (char_length(trim(name)) between 2 and 120),
  description text not null default '',
  token_prefix text not null check (token_prefix ~ '^[A-Z]{1,3}$'),
  avg_service_minutes integer not null default 5 check (avg_service_minutes between 1 and 180),
  daily_capacity integer not null default 100 check (daily_capacity between 1 and 2000),
  queue_mode public.queue_mode not null default 'walk_in',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (id, organization_id),
  unique (organization_id, token_prefix)
);

create index idx_services_org_active on public.services(organization_id, is_active);
create index idx_services_type on public.services(service_type) where is_active = true;

create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

-- Service counters (physical desks)
create table public.counters (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  service_id uuid not null,
  name text not null check (char_length(trim(name)) between 1 and 60),
  status public.counter_status not null default 'standby',
  current_token_id uuid,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (id, organization_id),
  unique (organization_id, name),
  -- Enforces that a counter's assigned service belongs to the same organization
  constraint fk_counters_service_org
    foreign key (service_id, organization_id)
    references public.services(id, organization_id)
    on delete restrict
);

create index idx_counters_org_service on public.counters(organization_id, service_id, status);

create trigger trg_counters_updated_at
  before update on public.counters
  for each row execute function public.set_updated_at();

-- Explicit counter staff assignments (determines which counter_staff can operate which counter)
create table public.counter_staff_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  counter_id uuid not null,
  user_id uuid not null,
  is_active boolean not null default true,
  assigned_by uuid references auth.users(id) on delete set null,
  assigned_at timestamptz not null default timezone('utc', now()),
  unassigned_at timestamptz,
  constraint fk_csa_counter_org
    foreign key (counter_id, organization_id)
    references public.counters(id, organization_id)
    on delete cascade,
  constraint fk_csa_member_org
    foreign key (organization_id, user_id)
    references public.organization_members(organization_id, user_id)
    on delete cascade
);

-- A staff member can have at most one active assignment to a given counter
create unique index uq_csa_active_counter_user
  on public.counter_staff_assignments(counter_id, user_id)
  where is_active = true;

create index idx_csa_user_active
  on public.counter_staff_assignments(user_id, organization_id)
  where is_active = true;

-- Daily queue session per service (single source for daily token sequence & non-PII summary metrics)
create table public.queue_sessions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  service_id uuid not null,
  service_date date not null default public.current_dhaka_date(),
  last_sequence integer not null default 0 check (last_sequence >= 0),
  is_open boolean not null default true,
  -- Non-PII aggregates maintained solely by DB triggers/RPCs for safe Realtime broadcasts
  waiting_count integer not null default 0 check (waiting_count >= 0),
  held_count integer not null default 0 check (held_count >= 0),
  active_counters_count integer not null default 0 check (active_counters_count >= 0),
  last_called_token_number text,
  queue_status public.queue_congestion_status not null default 'normal',
  last_updated_at timestamptz not null default timezone('utc', now()),
  unique (service_id, service_date),
  unique (id, organization_id, service_id),
  constraint fk_qs_service_org
    foreign key (service_id, organization_id)
    references public.services(id, organization_id)
    on delete cascade
);

create index idx_queue_sessions_org_date on public.queue_sessions(organization_id, service_date);

-- Walk-in tokens (single source of truth for token lifecycle)
create table public.tokens (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  service_id uuid not null,
  session_id uuid not null,
  counter_id uuid,
  user_id uuid not null references auth.users(id) on delete cascade,
  family_member_id uuid references public.family_members(id) on delete set null,
  passenger_name text not null check (char_length(trim(passenger_name)) between 1 and 120),
  sequence_number integer not null check (sequence_number > 0),
  token_number text not null check (token_number ~ '^[A-Z]{1,3}[0-9]{3,}$'),
  status public.token_status not null default 'waiting',
  idempotency_key text,
  idempotency_hash text,
  qr_payload text not null,
  two_ahead_notified boolean not null default false,
  booked_at timestamptz not null default timezone('utc', now()),
  called_at timestamptz,
  serving_started_at timestamptz,
  held_at timestamptz,
  completed_at timestamptz,
  skipped_at timestamptz,
  cancelled_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now()),
  -- Prevents duplicate sequence numbers or token labels within the same queue session
  unique (session_id, sequence_number),
  unique (session_id, token_number),
  constraint fk_tokens_session_org_service
    foreign key (session_id, organization_id, service_id)
    references public.queue_sessions(id, organization_id, service_id)
    on delete cascade,
  constraint fk_tokens_counter_org
    foreign key (counter_id, organization_id)
    references public.counters(id, organization_id)
    on delete set null
);

create unique index uq_tokens_user_idempotency
  on public.tokens(user_id, idempotency_key)
  where idempotency_key is not null;

create index idx_tokens_session_queue
  on public.tokens(session_id, status, sequence_number);

create index idx_tokens_user_status
  on public.tokens(user_id, status, booked_at desc);

create index idx_tokens_org_booked
  on public.tokens(organization_id, booked_at desc);

create trigger trg_tokens_updated_at
  before update on public.tokens
  for each row execute function public.set_updated_at();

-- Add deferred FK from counters.current_token_id -> tokens.id
alter table public.counters
  add constraint fk_counters_current_token
  foreign key (current_token_id)
  references public.tokens(id)
  on delete set null;

-- In-app notifications (Supabase Realtime)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete set null,
  token_id uuid references public.tokens(id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_notifications_user_unread
  on public.notifications(user_id, is_read, created_at desc);

-- Immutable queue audit trail
create table public.queue_activity_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  counter_id uuid references public.counters(id) on delete set null,
  token_id uuid references public.tokens(id) on delete set null,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  action public.queue_action_type not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_activity_logs_org_created
  on public.queue_activity_logs(organization_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 4. Auth Profile Auto-Provisioning Trigger
-- ---------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lang text;
begin
  v_lang := case
    when new.raw_user_meta_data ->> 'preferred_language' in ('en', 'bn')
      then new.raw_user_meta_data ->> 'preferred_language'
    else 'en'
  end;

  insert into public.profiles (id, full_name, email, phone, preferred_language)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'User'), '@', 1)),
    new.email,
    new.phone,
    v_lang
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- 5. Queue Status Transition State Machine
-- ---------------------------------------------------------------------------
create or replace function private.enforce_token_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_allowed boolean := false;
begin
  if new.status = old.status then
    return new;
  end if;

  case old.status
    when 'waiting' then
      v_allowed := new.status in ('called', 'serving', 'held', 'skipped', 'cancelled');
    when 'called' then
      v_allowed := new.status in ('serving', 'held', 'completed', 'skipped', 'cancelled');
    when 'serving' then
      v_allowed := new.status in ('completed', 'held', 'skipped');
    when 'held' then
      v_allowed := new.status in ('called', 'serving', 'skipped', 'cancelled');
    when 'completed', 'skipped', 'cancelled' then
      v_allowed := false;
  end case;

  if not v_allowed then
    raise exception 'Invalid token status transition from % to %', old.status, new.status
      using errcode = '23514';
  end if;

  if new.status = 'called' and new.called_at is null then
    new.called_at := timezone('utc', now());
  elsif new.status = 'serving' and new.serving_started_at is null then
    new.serving_started_at := timezone('utc', now());
  elsif new.status = 'held' and new.held_at is null then
    new.held_at := timezone('utc', now());
  elsif new.status = 'completed' and new.completed_at is null then
    new.completed_at := timezone('utc', now());
  elsif new.status = 'skipped' and new.skipped_at is null then
    new.skipped_at := timezone('utc', now());
  elsif new.status = 'cancelled' and new.cancelled_at is null then
    new.cancelled_at := timezone('utc', now());
  end if;

  return new;
end;
$$;

create trigger trg_tokens_status_transition
  before update of status on public.tokens
  for each row execute function private.enforce_token_status_transition();

-- ---------------------------------------------------------------------------
-- 6. Single-Source Queue Session Summary Sync Trigger
-- ---------------------------------------------------------------------------
create or replace function private.recompute_queue_session_summary(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_service_id uuid;
  v_waiting int;
  v_held int;
  v_active_counters int;
  v_last_called text;
  v_is_open boolean;
  v_congestion public.queue_congestion_status;
begin
  select qs.service_id, qs.is_open
  into v_service_id, v_is_open
  from public.queue_sessions qs
  where qs.id = p_session_id;

  if v_service_id is null then
    return;
  end if;

  select
    count(*) filter (where t.status = 'waiting'),
    count(*) filter (where t.status = 'held')
  into v_waiting, v_held
  from public.tokens t
  where t.session_id = p_session_id;

  select count(*)
  into v_active_counters
  from public.counters c
  where c.service_id = v_service_id
    and c.status = 'online';

  select t.token_number
  into v_last_called
  from public.tokens t
  where t.session_id = p_session_id
    and t.status in ('called', 'serving')
  order by coalesce(t.called_at, t.updated_at) desc
  limit 1;

  if v_last_called is null then
    select t.token_number
    into v_last_called
    from public.tokens t
    where t.session_id = p_session_id
      and t.status = 'completed'
    order by coalesce(t.completed_at, t.updated_at) desc
    limit 1;
  end if;

  if not v_is_open or v_active_counters = 0 then
    v_congestion := 'paused';
  elsif v_waiting >= (v_active_counters * 10) then
    v_congestion := 'busy';
  elsif v_waiting >= (v_active_counters * 5) then
    v_congestion := 'moderate';
  else
    v_congestion := 'normal';
  end if;

  update public.queue_sessions
  set
    waiting_count = coalesce(v_waiting, 0),
    held_count = coalesce(v_held, 0),
    active_counters_count = coalesce(v_active_counters, 0),
    last_called_token_number = v_last_called,
    queue_status = v_congestion,
    last_updated_at = timezone('utc', now())
  where id = p_session_id;
end;
$$;

create or replace function private.trg_sync_session_from_tokens()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.recompute_queue_session_summary(coalesce(new.session_id, old.session_id));
  return null;
end;
$$;

create trigger trg_tokens_sync_session
  after insert or update or delete on public.tokens
  for each row execute function private.trg_sync_session_from_tokens();

create or replace function private.trg_sync_session_from_counters()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session_id uuid;
begin
  select qs.id
  into v_session_id
  from public.queue_sessions qs
  where qs.service_id = coalesce(new.service_id, old.service_id)
    and qs.service_date = public.current_dhaka_date();

  if v_session_id is not null then
    perform private.recompute_queue_session_summary(v_session_id);
  end if;

  return null;
end;
$$;

create trigger trg_counters_sync_session
  after insert or update or delete on public.counters
  for each row execute function private.trg_sync_session_from_counters();

-- ---------------------------------------------------------------------------
-- 7. Private RBAC Helper Functions (used by RLS & RPCs)
-- ---------------------------------------------------------------------------
create or replace function private.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = (select auth.uid())
      and om.is_active = true
  );
$$;

create or replace function private.is_org_admin(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = (select auth.uid())
      and om.role = 'org_admin'
      and om.is_active = true
  );
$$;

create or replace function private.can_operate_counter(p_counter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.counters c
    join public.organization_members om
      on om.organization_id = c.organization_id
     and om.user_id = (select auth.uid())
     and om.is_active = true
    where c.id = p_counter_id
      and (
        om.role = 'org_admin'
        or exists (
          select 1
          from public.counter_staff_assignments csa
          where csa.counter_id = c.id
            and csa.user_id = (select auth.uid())
            and csa.is_active = true
        )
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- 8. Atomic Booking & Queue Operations (Public RPCs)
-- ---------------------------------------------------------------------------

-- Helper: Trigger "2 people ahead" notification inside active transaction
create or replace function private.notify_two_ahead(p_session_id uuid, p_service_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_active_serving integer;
  v_token record;
  v_org_name text;
  v_svc_name text;
begin
  select count(*)
  into v_active_serving
  from public.tokens t
  where t.session_id = p_session_id
    and t.status in ('called', 'serving');

  for v_token in
    with ranked as (
      select
        t.id,
        t.user_id,
        t.organization_id,
        t.token_number,
        t.two_ahead_notified,
        (row_number() over (order by t.sequence_number asc) - 1) + least(v_active_serving, 1) as people_ahead
      from public.tokens t
      where t.session_id = p_session_id
        and t.status = 'waiting'
    )
    select r.*
    from ranked r
    where r.people_ahead <= 2
      and r.two_ahead_notified = false
  loop
    select o.name, s.name
    into v_org_name, v_svc_name
    from public.organizations o
    join public.services s on s.organization_id = o.id
    where o.id = v_token.organization_id
      and s.id = p_service_id;

    update public.tokens
    set two_ahead_notified = true
    where id = v_token.id;

    insert into public.notifications (user_id, organization_id, token_id, type, title, body)
    values (
      v_token.user_id,
      v_token.organization_id,
      v_token.id,
      'two_ahead',
      'Your turn is approaching',
      format(
        'Token %s (%s at %s) has %s %s ahead. Please be nearby.',
        v_token.token_number,
        v_svc_name,
        v_org_name,
        v_token.people_ahead,
        case when v_token.people_ahead = 1 then 'person' else 'people' end
      )
    );
  end loop;
end;
$$;

-- Atomic walk-in token booking (today's active queue only)
create or replace function public.book_walkin_token(
  p_organization_id uuid,
  p_service_id uuid,
  p_family_member_id uuid default null,
  p_idempotency_key text default null
)
returns public.tokens
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_today date := public.current_dhaka_date();
  v_idempotency_key text := nullif(trim(p_idempotency_key), '');
  v_service public.services%rowtype;
  v_org public.organizations%rowtype;
  v_session public.queue_sessions%rowtype;
  v_existing public.tokens%rowtype;
  v_payload_hash text;
  v_passenger_name text;
  v_next_seq integer;
  v_token_number text;
  v_created public.tokens%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  v_payload_hash := md5(
    coalesce(p_organization_id::text, '') || ':' ||
    coalesce(p_service_id::text, '') || ':' ||
    coalesce(p_family_member_id::text, '')
  );

  if v_idempotency_key is not null then
    select *
    into v_existing
    from public.tokens t
    where t.user_id = v_uid
      and t.idempotency_key = v_idempotency_key;

    if found then
      if v_existing.idempotency_hash is distinct from v_payload_hash then
        raise exception 'Idempotency key reused with different payload' using errcode = '23505';
      end if;
      return v_existing;
    end if;
  end if;

  select *
  into v_org
  from public.organizations o
  where o.id = p_organization_id
    and o.is_active = true;

  if not found then
    raise exception 'Diagnostic centre not found or inactive' using errcode = 'P0002';
  end if;

  -- Lock service row to serialize capacity checks and session initialization
  select *
  into v_service
  from public.services s
  where s.id = p_service_id
    and s.organization_id = p_organization_id
    and s.is_active = true
  for update;

  if not found then
    raise exception 'Service not found or inactive' using errcode = 'P0002';
  end if;

  if v_service.queue_mode <> 'walk_in' then
    raise exception 'Fixed appointments are not yet enabled; walk-in queue only' using errcode = '22023';
  end if;

  -- Resolve passenger name (self or verified family member)
  if p_family_member_id is not null then
    select fm.full_name
    into v_passenger_name
    from public.family_members fm
    where fm.id = p_family_member_id
      and fm.profile_id = v_uid;

    if v_passenger_name is null then
      raise exception 'Family member not found' using errcode = '42501';
    end if;
  else
    select nullif(trim(p.full_name), '')
    into v_passenger_name
    from public.profiles p
    where p.id = v_uid;

    v_passenger_name := coalesce(v_passenger_name, 'Guest');
  end if;

  -- Ensure today's queue session exists and lock it
  insert into public.queue_sessions (organization_id, service_id, service_date)
  values (p_organization_id, p_service_id, v_today)
  on conflict (service_id, service_date) do nothing;

  select *
  into v_session
  from public.queue_sessions qs
  where qs.service_id = p_service_id
    and qs.service_date = v_today
  for update;

  if not v_session.is_open then
    raise exception 'Queue session is currently closed for today' using errcode = '22023';
  end if;

  if v_session.last_sequence >= v_service.daily_capacity then
    raise exception 'Daily walk-in token capacity reached' using errcode = '22023';
  end if;

  v_next_seq := v_session.last_sequence + 1;
  v_token_number := v_service.token_prefix || lpad(v_next_seq::text, 3, '0');

  update public.queue_sessions
  set last_sequence = v_next_seq
  where id = v_session.id;

  insert into public.tokens (
    organization_id,
    service_id,
    session_id,
    user_id,
    family_member_id,
    passenger_name,
    sequence_number,
    token_number,
    status,
    idempotency_key,
    idempotency_hash,
    qr_payload
  )
  values (
    p_organization_id,
    p_service_id,
    v_session.id,
    v_uid,
    p_family_member_id,
    v_passenger_name,
    v_next_seq,
    v_token_number,
    'waiting',
    v_idempotency_key,
    v_payload_hash,
    replace(gen_random_uuid()::text, '-', '')
  )
  returning * into v_created;

  insert into public.queue_activity_logs (
    organization_id,
    service_id,
    token_id,
    actor_user_id,
    action,
    metadata
  )
  values (
    p_organization_id,
    p_service_id,
    v_created.id,
    v_uid,
    'booked',
    jsonb_build_object('token_number', v_token_number, 'passenger_name', v_passenger_name)
  );

  insert into public.notifications (user_id, organization_id, token_id, type, title, body)
  values (
    v_uid,
    p_organization_id,
    v_created.id,
    'booking_confirmed',
    'Token booking confirmed',
    format('Walk-in token %s is confirmed for %s at %s.', v_token_number, v_service.name, v_org.name)
  );

  perform private.notify_two_ahead(v_session.id, p_service_id);

  return v_created;
end;
$$;

-- Atomic customer token cancellation
create or replace function public.cancel_walkin_token(p_token_id uuid)
returns public.tokens
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_token public.tokens%rowtype;
  v_updated public.tokens%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select *
  into v_token
  from public.tokens t
  where t.id = p_token_id
    and t.user_id = v_uid
  for update;

  if not found then
    raise exception 'Token not found or access denied' using errcode = '42501';
  end if;

  update public.counters
  set current_token_id = null
  where current_token_id = v_token.id;

  update public.tokens
  set status = 'cancelled',
      counter_id = null
  where id = v_token.id
  returning * into v_updated;

  insert into public.queue_activity_logs (
    organization_id,
    service_id,
    counter_id,
    token_id,
    actor_user_id,
    action,
    metadata
  )
  values (
    v_updated.organization_id,
    v_updated.service_id,
    v_token.counter_id,
    v_updated.id,
    v_uid,
    'cancelled',
    jsonb_build_object('token_number', v_updated.token_number)
  );

  perform private.notify_two_ahead(v_updated.session_id, v_updated.service_id);

  return v_updated;
end;
$$;

-- Atomic admin/staff queue action: call_next | start_serving | complete | skip | hold | recall
create or replace function public.advance_queue_action(
  p_counter_id uuid,
  p_action text,
  p_target_token_id uuid default null
)
returns public.tokens
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_today date := public.current_dhaka_date();
  v_counter public.counters%rowtype;
  v_session public.queue_sessions%rowtype;
  v_token public.tokens%rowtype;
  v_updated public.tokens%rowtype;
  v_log_action public.queue_action_type;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not private.can_operate_counter(p_counter_id) then
    raise exception 'Not authorized to operate this counter' using errcode = '42501';
  end if;

  -- Lock counter row
  select *
  into v_counter
  from public.counters c
  where c.id = p_counter_id
  for update;

  if not found then
    raise exception 'Counter not found' using errcode = 'P0002';
  end if;

  if v_counter.status <> 'online' then
    raise exception 'Counter must be online to perform queue actions' using errcode = '22023';
  end if;

  if p_action = 'call_next' then
    if v_counter.current_token_id is not null then
      raise exception 'Counter already has an active token; complete, hold, or skip it first' using errcode = '22023';
    end if;

    select *
    into v_session
    from public.queue_sessions qs
    where qs.service_id = v_counter.service_id
      and qs.service_date = v_today;

    if not found then
      raise exception 'No active queue session for today' using errcode = 'P0002';
    end if;

    select *
    into v_token
    from public.tokens t
    where t.session_id = v_session.id
      and t.status = 'waiting'
    order by t.sequence_number asc
    limit 1
    for update skip locked;

    if not found then
      raise exception 'No waiting tokens in queue' using errcode = 'P0002';
    end if;

    update public.tokens
    set status = 'called',
        counter_id = v_counter.id
    where id = v_token.id
    returning * into v_updated;

    update public.counters
    set current_token_id = v_updated.id
    where id = v_counter.id;

    v_log_action := 'called';

    insert into public.notifications (user_id, organization_id, token_id, type, title, body)
    values (
      v_updated.user_id,
      v_updated.organization_id,
      v_updated.id,
      'token_called',
      format('Now serving %s', v_updated.token_number),
      format('Please proceed to %s now.', v_counter.name)
    );

  elsif p_action = 'start_serving' then
    if v_counter.current_token_id is null then
      raise exception 'No active token at this counter' using errcode = '22023';
    end if;

    update public.tokens
    set status = 'serving'
    where id = v_counter.current_token_id
    returning * into v_updated;

    v_log_action := 'serving_started';

  elsif p_action = 'complete' then
    if v_counter.current_token_id is null then
      raise exception 'No active token at this counter to complete' using errcode = '22023';
    end if;

    update public.tokens
    set status = 'completed'
    where id = v_counter.current_token_id
    returning * into v_updated;

    update public.counters
    set current_token_id = null
    where id = v_counter.id;

    v_log_action := 'completed';

  elsif p_action = 'hold' then
    if v_counter.current_token_id is null then
      raise exception 'No active token at this counter to hold' using errcode = '22023';
    end if;

    update public.tokens
    set status = 'held',
        counter_id = null
    where id = v_counter.current_token_id
    returning * into v_updated;

    update public.counters
    set current_token_id = null
    where id = v_counter.id;

    v_log_action := 'held';

    insert into public.notifications (user_id, organization_id, token_id, type, title, body)
    values (
      v_updated.user_id,
      v_updated.organization_id,
      v_updated.id,
      'token_held',
      format('Token %s placed on hold', v_updated.token_number),
      'Your token is on hold. Contact the service counter when ready.'
    );

  elsif p_action = 'skip' then
    if p_target_token_id is not null then
      select *
      into v_token
      from public.tokens t
      where t.id = p_target_token_id
        and t.organization_id = v_counter.organization_id
        and t.service_id = v_counter.service_id
      for update;

      if not found then
        raise exception 'Target token not found for this counter service' using errcode = 'P0002';
      end if;

      if v_counter.current_token_id = v_token.id then
        update public.counters
        set current_token_id = null
        where id = v_counter.id;
      end if;

      update public.tokens
      set status = 'skipped',
          counter_id = null
      where id = v_token.id
      returning * into v_updated;
    else
      if v_counter.current_token_id is null then
        raise exception 'No active token at this counter to skip' using errcode = '22023';
      end if;

      update public.tokens
      set status = 'skipped',
          counter_id = null
      where id = v_counter.current_token_id
      returning * into v_updated;

      update public.counters
      set current_token_id = null
      where id = v_counter.id;
    end if;

    v_log_action := 'skipped';

    insert into public.notifications (user_id, organization_id, token_id, type, title, body)
    values (
      v_updated.user_id,
      v_updated.organization_id,
      v_updated.id,
      'token_skipped',
      format('Token %s was skipped', v_updated.token_number),
      'Your token was marked as skipped because the desk received no response.'
    );

  elsif p_action = 'recall' then
    if v_counter.current_token_id is not null then
      raise exception 'Counter already has an active token; complete, hold, or skip it first' using errcode = '22023';
    end if;

    if p_target_token_id is null then
      raise exception 'Target held token ID is required for recall' using errcode = '22023';
    end if;

    select *
    into v_token
    from public.tokens t
    where t.id = p_target_token_id
      and t.organization_id = v_counter.organization_id
      and t.service_id = v_counter.service_id
      and t.status = 'held'
    for update;

    if not found then
      raise exception 'Held token not found for this service' using errcode = 'P0002';
    end if;

    update public.tokens
    set status = 'called',
        counter_id = v_counter.id
    where id = v_token.id
    returning * into v_updated;

    update public.counters
    set current_token_id = v_updated.id
    where id = v_counter.id;

    v_log_action := 'recalled';

    insert into public.notifications (user_id, organization_id, token_id, type, title, body)
    values (
      v_updated.user_id,
      v_updated.organization_id,
      v_updated.id,
      'token_called',
      format('Token %s recalled', v_updated.token_number),
      format('Please proceed to %s now.', v_counter.name)
    );
  else
    raise exception 'Unsupported queue action: %', p_action using errcode = '22023';
  end if;

  insert into public.queue_activity_logs (
    organization_id,
    service_id,
    counter_id,
    token_id,
    actor_user_id,
    action,
    metadata
  )
  values (
    v_updated.organization_id,
    v_updated.service_id,
    v_counter.id,
    v_updated.id,
    v_uid,
    v_log_action,
    jsonb_build_object('token_number', v_updated.token_number, 'status', v_updated.status)
  );

  perform private.notify_two_ahead(v_updated.session_id, v_updated.service_id);

  return v_updated;
end;
$$;

revoke all on function private.is_org_member(uuid) from public, anon;
grant execute on function private.is_org_member(uuid) to authenticated;

revoke all on function private.is_org_admin(uuid) from public, anon;
grant execute on function private.is_org_admin(uuid) to authenticated;

revoke all on function private.can_operate_counter(uuid) from public, anon, authenticated;

revoke all on function public.book_walkin_token(uuid, uuid, uuid, text) from public, anon;
grant execute on function public.book_walkin_token(uuid, uuid, uuid, text) to authenticated;

revoke all on function public.cancel_walkin_token(uuid) from public, anon;
grant execute on function public.cancel_walkin_token(uuid) to authenticated;

revoke all on function public.advance_queue_action(uuid, text, uuid) from public, anon;
grant execute on function public.advance_queue_action(uuid, text, uuid) to authenticated;
