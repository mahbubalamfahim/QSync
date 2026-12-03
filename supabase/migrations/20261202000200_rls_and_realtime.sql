-- QSync Phase 1: Row Level Security (RLS) & Realtime Publication

-- 1. Enable RLS on every public table
alter table public.profiles enable row level security;
alter table public.family_members enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.services enable row level security;
alter table public.counters enable row level security;
alter table public.counter_staff_assignments enable row level security;
alter table public.queue_sessions enable row level security;
alter table public.tokens enable row level security;
alter table public.notifications enable row level security;
alter table public.queue_activity_logs enable row level security;

-- ---------------------------------------------------------------------------
-- 2. Profiles (user owns their own profile)
-- ---------------------------------------------------------------------------
create policy profiles_select_own
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------------------------------------------------------------------------
-- 3. Family Members (user manages their own saved family profiles)
-- ---------------------------------------------------------------------------
create policy family_members_select_own
  on public.family_members for select
  to authenticated
  using ((select auth.uid()) = profile_id);

create policy family_members_insert_own
  on public.family_members for insert
  to authenticated
  with check ((select auth.uid()) = profile_id);

create policy family_members_update_own
  on public.family_members for update
  to authenticated
  using ((select auth.uid()) = profile_id)
  with check ((select auth.uid()) = profile_id);

create policy family_members_delete_own
  on public.family_members for delete
  to authenticated
  using ((select auth.uid()) = profile_id);

-- ---------------------------------------------------------------------------
-- 4. Public Discovery Catalog (Non-PII operational metadata)
-- ---------------------------------------------------------------------------
create policy organizations_anon_read
  on public.organizations for select
  to anon
  using (is_active = true);

create policy organizations_authenticated_read
  on public.organizations for select
  to authenticated
  using (is_active = true or (select private.is_org_member(id)));

create policy organizations_admin_update
  on public.organizations for update
  to authenticated
  using ((select private.is_org_admin(id)))
  with check ((select private.is_org_admin(id)));

create policy services_anon_read
  on public.services for select
  to anon
  using (is_active = true);

create policy services_authenticated_read
  on public.services for select
  to authenticated
  using (is_active = true or (select private.is_org_member(organization_id)));

create policy services_admin_insert
  on public.services for insert
  to authenticated
  with check ((select private.is_org_admin(organization_id)));

create policy services_admin_update
  on public.services for update
  to authenticated
  using ((select private.is_org_admin(organization_id)))
  with check ((select private.is_org_admin(organization_id)));

create policy counters_public_read
  on public.counters for select
  to anon, authenticated
  using (true);

create policy counters_admin_insert
  on public.counters for insert
  to authenticated
  with check ((select private.is_org_admin(organization_id)));

create policy counters_admin_update
  on public.counters for update
  to authenticated
  using ((select private.is_org_admin(organization_id)))
  with check ((select private.is_org_admin(organization_id)));

-- Queue sessions: non-PII operational counts readable publicly; writes happen strictly via triggers/RPCs
create policy queue_sessions_public_read
  on public.queue_sessions for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- 5. Organization Members & Counter Staff Assignments
-- ---------------------------------------------------------------------------
create policy org_members_select_self_or_org
  on public.organization_members for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_org_admin(organization_id))
  );

create policy org_members_admin_insert
  on public.organization_members for insert
  to authenticated
  with check ((select private.is_org_admin(organization_id)));

create policy org_members_admin_update
  on public.organization_members for update
  to authenticated
  using ((select private.is_org_admin(organization_id)))
  with check ((select private.is_org_admin(organization_id)));

create policy csa_select_self_or_org
  on public.counter_staff_assignments for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_org_member(organization_id))
  );

create policy csa_admin_insert
  on public.counter_staff_assignments for insert
  to authenticated
  with check ((select private.is_org_admin(organization_id)));

create policy csa_admin_update
  on public.counter_staff_assignments for update
  to authenticated
  using ((select private.is_org_admin(organization_id)))
  with check ((select private.is_org_admin(organization_id)));

-- ---------------------------------------------------------------------------
-- 6. Tokens (Strict PII protection: customer sees own; org staff sees org queue; writes via atomic RPCs)
-- ---------------------------------------------------------------------------
create policy tokens_select_own_or_org_member
  on public.tokens for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_org_member(organization_id))
  );

-- Direct client INSERT/UPDATE/DELETE intentionally omitted so booking & status changes
-- must pass through atomic RPCs (book_walkin_token, cancel_walkin_token, advance_queue_action).

-- ---------------------------------------------------------------------------
-- 7. Notifications (Customer owns their notifications)
-- ---------------------------------------------------------------------------
create policy notifications_select_own
  on public.notifications for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy notifications_update_own
  on public.notifications for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 8. Queue Activity Logs (Org members only)
-- ---------------------------------------------------------------------------
create policy activity_logs_select_org_member
  on public.queue_activity_logs for select
  to authenticated
  using ((select private.is_org_member(organization_id)));

-- ---------------------------------------------------------------------------
-- 9. Supabase Realtime Publication
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.queue_sessions;
alter publication supabase_realtime add table public.counters;
alter publication supabase_realtime add table public.tokens;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.queue_activity_logs;
