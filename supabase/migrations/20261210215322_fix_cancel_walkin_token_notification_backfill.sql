-- QSync: Fix cancel_walkin_token — add missing cancellation notification
--
-- This migration replaces public.cancel_walkin_token (previously defined in
-- 20261202000100_init_qsync_schema.sql and later overridden by
-- 20261208000400_cancellation_notifications.sql and
-- 20261210211816_fix_cancel_walkin_token_idempotent.sql) with a version
-- that:
--   1. Returns early if the token is already cancelled, but FIRST emits the
--      missing cancellation notification if absent, without changing
--      cancelled_at, counter_id, or re-dispatching two-ahead notifications.
--   2. Sets cancelled_at = timezone('utc', now()) on first cancellation
--   3. Preserves all existing authorization, status transition, notification,
--     and queue activity logging behavior.
--
-- Additionally, this migration backfills cancellation notifications for
-- already-cancelled tokens that were cancelled by an older version of
-- cancel_walkin_token and never received a notification.
--
-- Note: The 'token_cancelled' enum value is added by migration
-- 20261208000400_cancellation_notifications.sql which must run before this
-- migration. This migration only replaces cancel_walkin_token; it does not
-- modify the notification_type enum.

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
  v_org_name text;
  v_svc_name text;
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

  -- Already cancelled: emit the missing cancellation notification if absent,
  -- but do NOT change cancelled_at, counter_id, or re-dispatch two-ahead.
  if v_token.status = 'cancelled' then
    select o.name, s.name
    into v_org_name, v_svc_name
    from public.organizations o
    join public.services s on s.id = v_token.service_id and s.organization_id = o.id
    where o.id = v_token.organization_id;

    insert into public.notifications (user_id, organization_id, token_id, type, title, body)
    select
      v_token.user_id,
      v_token.organization_id,
      v_token.id,
      'token_cancelled',
      format('Token %s cancelled', v_token.token_number),
      format(
        'Your walk-in token %s (%s at %s) has been cancelled and will no longer be called.',
        v_token.token_number,
        v_svc_name,
        v_org_name
      )
    where not exists (
      select 1
      from public.notifications n
      where n.token_id = v_token.id
        and n.type = 'token_cancelled'
    );

    return v_token;
  end if;

  select o.name, s.name
  into v_org_name, v_svc_name
  from public.organizations o
  join public.services s on s.id = v_token.service_id and s.organization_id = o.id
  where o.id = v_token.organization_id;

  update public.counters
  set current_token_id = null
  where current_token_id = v_token.id;

  update public.tokens
  set status = 'cancelled',
      counter_id = null,
      cancelled_at = timezone('utc', now())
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

  insert into public.notifications (user_id, organization_id, token_id, type, title, body)
  select
    v_updated.user_id,
    v_updated.organization_id,
    v_updated.id,
    'token_cancelled',
    format('Token %s cancelled', v_updated.token_number),
    format(
      'Your walk-in token %s (%s at %s) has been cancelled and will no longer be called.',
      v_updated.token_number,
      v_svc_name,
      v_org_name
    )
  where not exists (
    select 1
    from public.notifications n
    where n.token_id = v_updated.id
      and n.type = 'token_cancelled'
  );

  perform private.notify_two_ahead(v_updated.session_id, v_updated.service_id);

  return v_updated;
end;
$$;

-- Backfill missing cancellation notifications for already-cancelled tokens
-- that were cancelled by an older version of cancel_walkin_token and never
-- received a notification.
insert into public.notifications (user_id, organization_id, token_id, type, title, body)
select
  t.user_id,
  t.organization_id,
  t.id,
  'token_cancelled',
  format('Token %s cancelled', t.token_number),
  format(
    'Your walk-in token %s (%s at %s) has been cancelled and will no longer be called.',
    t.token_number,
    s.name,
    o.name
  )
from public.tokens t
join public.services s on s.id = t.service_id
join public.organizations o on o.id = s.organization_id
where t.status = 'cancelled'
  and not exists (
    select 1
    from public.notifications n
    where n.token_id = t.id
      and n.type = 'token_cancelled'
  );