-- QSync Phase 1: Diagnostic Centres DEMO DATA Seed
-- IMPORTANT: All seeded records are marked is_demo = true.
-- These simulated centres are NOT connected to any real healthcare institutions.

-- 1. Seed 3 Dhaka Diagnostic Centres (DEMO DATA)
insert into public.organizations (
  id, org_code, name, slug, category, address, area, city, latitude, longitude, is_demo, is_active
)
values
  (
    '11111111-1111-4111-8111-111111111101',
    'PDC-DEMO-01',
    'Popular Diagnostic Centre · Dhanmondi (DEMO DATA)',
    'popular-diagnostic-dhanmondi-demo',
    'diagnostic_centre',
    'House 16, Road 2, Dhanmondi, Dhaka 1205',
    'Dhanmondi',
    'Dhaka',
    23.7461,
    90.3742,
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'ISDC-DEMO-02',
    'Ibn Sina Diagnostic Centre · Dhanmondi (DEMO DATA)',
    'ibn-sina-diagnostic-dhanmondi-demo',
    'diagnostic_centre',
    'House 48, Road 9/A, Satmasjid Road, Dhaka 1209',
    'Dhanmondi',
    'Dhaka',
    23.7433,
    90.3717,
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'LBD-DEMO-03',
    'Labaid Diagnostic · Gulshan (DEMO DATA)',
    'labaid-diagnostic-gulshan-demo',
    'diagnostic_centre',
    'House 13/A, Road 35, Gulshan 2, Dhaka 1212',
    'Gulshan',
    'Dhaka',
    23.7925,
    90.4078,
    true,
    true
  )
on conflict (org_code) do nothing;

-- 2. Seed Diagnostic Services across centres (shared service_type enables wait comparison)
insert into public.services (
  id, organization_id, service_type, name, description, token_prefix, avg_service_minutes, daily_capacity, queue_mode, is_active
)
values
  -- Popular Diagnostic Centre (DEMO)
  ('22222222-2222-4222-8222-222222222101', '11111111-1111-4111-8111-111111111101', 'blood_test', 'Blood Test & Sample Collection', 'Routine CBC, lipid profile, and fasting blood glucose collection', 'B', 4, 150, 'walk_in', true),
  ('22222222-2222-4222-8222-222222222102', '11111111-1111-4111-8111-111111111101', 'xray', 'Digital X-Ray', 'Chest and orthopedic digital radiography', 'X', 7, 90, 'walk_in', true),
  ('22222222-2222-4222-8222-222222222103', '11111111-1111-4111-8111-111111111101', 'ultrasound', 'Ultrasound Scan', 'Scheduled specialist imaging (Future Feature)', 'U', 12, 40, 'fixed_appointment', true),

  -- Ibn Sina Diagnostic Centre (DEMO)
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111102', 'blood_test', 'Blood Test & Sample Collection', 'Walk-in hematology and biochemistry sample desk', 'B', 3, 180, 'walk_in', true),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 'ecg', 'ECG Screening', '12-lead resting electrocardiogram', 'E', 6, 80, 'walk_in', true),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111102', 'xray', 'Digital X-Ray', 'General radiography imaging', 'X', 8, 70, 'walk_in', true),

  -- Labaid Diagnostic Gulshan (DEMO)
  ('22222222-2222-4222-8222-222222222301', '11111111-1111-4111-8111-111111111103', 'blood_test', 'Blood Test & Sample Collection', 'Phlebotomy & pathology sample intake', 'B', 5, 120, 'walk_in', true),
  ('22222222-2222-4222-8222-222222222302', '11111111-1111-4111-8111-111111111103', 'ecg', 'ECG Screening', 'Cardiac resting ECG unit', 'E', 5, 60, 'walk_in', true)
on conflict (id) do nothing;

-- 3. Seed Counters
insert into public.counters (
  id, organization_id, service_id, name, status
)
values
  ('33333333-3333-4333-8333-333333333101', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222101', 'Counter 1', 'online'),
  ('33333333-3333-4333-8333-333333333102', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222101', 'Counter 2', 'standby'),
  ('33333333-3333-4333-8333-333333333103', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222102', 'Counter 3', 'online'),

  ('33333333-3333-4333-8333-333333333201', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222201', 'Counter 1', 'online'),
  ('33333333-3333-4333-8333-333333333202', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222201', 'Counter 2', 'online'),
  ('33333333-3333-4333-8333-333333333203', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222202', 'Counter 3', 'online'),
  ('33333333-3333-4333-8333-333333333204', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222203', 'Counter 4', 'online'),

  ('33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222301', 'Counter 1', 'online'),
  ('33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222302', 'Counter 2', 'online')
on conflict (id) do nothing;

-- 4. Initialize today's active queue sessions for walk-in diagnostic services
insert into public.queue_sessions (organization_id, service_id, service_date, is_open, active_counters_count)
select
  s.organization_id,
  s.id,
  public.current_dhaka_date(),
  true,
  (select count(*) from public.counters c where c.service_id = s.id and c.status = 'online')
from public.services s
where s.queue_mode = 'walk_in'
on conflict (service_id, service_date) do nothing;

-- NOTE FOR ADMIN/STAFF TEST PROVISIONING:
-- After creating real test users via Supabase Auth (Email/Password), link an org admin by running:
--   insert into public.organization_members (organization_id, user_id, role)
--   values ('11111111-1111-4111-8111-111111111101', '<AUTH_USER_UUID>', 'org_admin');
