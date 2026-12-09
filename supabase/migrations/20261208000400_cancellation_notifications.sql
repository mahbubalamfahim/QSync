-- QSync: Customer Cancellation Notifications
-- Adds token_cancelled notification type and emits an idempotent
-- cancellation notification from cancel_walkin_token when a customer
-- cancels their walk-in token.

-- ---------------------------------------------------------------------------
-- 1. Add cancellation notification type
-- ---------------------------------------------------------------------------
alter type public.notification_type add value 'token_cancelled';

-- ---------------------------------------------------------------------------
-- 2. Emit cancellation notification inside cancel_walkin_token (idempotent)
-- ---------------------------------------------------------------------------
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

  -- Notify the customer of the cancellation. Guarded with NOT EXISTS so
  -- retries / duplicate calls never create duplicate notification history.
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
