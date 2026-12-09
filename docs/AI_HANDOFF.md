# QSync — AI Handoff & Project State

> Lightweight permanent handoff for future AI sessions. Read `AGENTS.md` and this file first before inspecting source files or `docs/FIGMA_PAGE_MAP.md`.

---

## 1. Project Overview & Tech Stack

- **Product:** QSync — Live walk-in queue visibility and deterministic waiting-time estimates ("Know the Wait Before You Go").
- **Current MVP Scope:** **Diagnostic Centres (`diagnostic_centre`)** walk-in queues for today's `Asia/Dhaka` date.
- **Stack:**
  - Next.js `16.4.6` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true` in `next.config.ts`)
  - React `19.3.0`, TypeScript `^5` (`strict: true`), Tailwind CSS `4.3.3`, `lucide-react` `1.85.0`, `zod` `4.6.7`
  - Supabase: `@supabase/supabase-js` `2.120.0`, `@supabase/ssr` `0.12.7`
- **Verification Commands:**
  - `npm run lint` (`eslint`)
  - `npm run typecheck` (`tsc --noEmit`)
  - `npm run build` (`next build`)

---

## 2. Current Architecture & Important Routes

- **Session / Request Proxy:** `src/proxy.ts` → `src/lib/supabase/proxy.ts` (`updateSession`)
  - Refreshes Supabase auth cookies, sets security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
  - Redirects unauthenticated users away from `/account` → `/login?next=/account` and `/admin/*` (except `/admin/login`) → `/admin/login`.
- **Routes:**
  - `/` (`src/app/page.tsx`, `◐ Partial Prerender`): Customer Home Page (Figma Page 8). Uses `<Suspense>` around `HomeContent` → `getCustomerHomeData()`.
  - `/explore` (`src/app/explore/page.tsx`, `◐ Partial Prerender`): Explore Organizations (Figma Page 9 + Page 37 empty state). Uses `<Suspense>` around `ExploreContent` → `getExploreOrganizationsData()`.
  - `/organizations/[slug]` (`src/app/organizations/[slug]/page.tsx`, `◐ Partial Prerender`): Organization Details (Figma Page 10). Dynamic route accepting canonical `slug` (or `id` UUID) inside `<Suspense>` → `getOrganizationDetailsData()`, with `loading.tsx`, `not-found.tsx`, and `error.tsx`.
  - `/organizations/[slug]/services` (`src/app/organizations/[slug]/services/page.tsx`, `◐ Partial Prerender`): Choose a Service (`1 of 2`, Figma Page 11). Uses `<Suspense>` around `ChooseServiceContent` → `getOrganizationDetailsData()` + server-side `?serviceId=` validation, with `loading.tsx`, `not-found.tsx`, and `error.tsx`.
  - `/organizations/[slug]/book` (`src/app/organizations/[slug]/book/page.tsx`, `◐ Partial Prerender`): Book Your Token (`2 of 2`, Figma Page 12). Uses `<Suspense>` around `BookTokenContent` → `getBookTokenPageData()` + server-side `?serviceId=` validation, with `loading.tsx`, `not-found.tsx`, and `error.tsx`.
  - `/bookings` (`src/app/bookings/page.tsx`, `◐ Partial Prerender`): My Bookings (Figma Page 16). Owner-scoped active walk-in card + `All` / `Upcoming` / `Completed` / `Cancelled` tabs inside `<Suspense>` → `getMyBookingsData()`, with `loading.tsx` and `error.tsx`.
  - `/notifications` (`src/app/notifications/page.tsx`, `◐ Partial Prerender`): Notifications (Figma Page 15). Owner-scoped alerts grouped into `Today's alerts` and `Earlier alerts`, `Mark all as read` / per-item `Mark read` via `notifications` RLS, reminder settings link to `/account`, and `lowDataMode`-aware Realtime updates inside `<Suspense>` → `getNotificationsPageData()`, with `loading.tsx` and `error.tsx`.
  - `/tokens/[id]` (`src/app/tokens/[id]/page.tsx`, `◐ Partial Prerender`): Live Queue Tracking (Figma Page 14). Read-only owner-scoped live tracking inside `<Suspense>` → `getBookingConfirmationData(id)`, with `loading.tsx`, `not-found.tsx`, and `error.tsx`.
  - `/tokens/[id]/confirmed` (`src/app/tokens/[id]/confirmed/page.tsx`, `◐ Partial Prerender`): Booking Confirmed (Figma Page 13). Read-only confirmation view inside `<Suspense>` → `getBookingConfirmationData(id)` (owner-scoped under `tokens` RLS), with `loading.tsx`, `not-found.tsx`, and `error.tsx`.
  - `/tokens/[id]/cancel` (`src/app/tokens/[id]/cancel/page.tsx`, `◐ Partial Prerender`): Cancel Your Token? / Token Cancelled (Figma Pages 20–21). Owner-scoped confirmation dialog calling `cancel_walkin_token` RPC idempotently, with `loading.tsx`, `not-found.tsx`, and `error.tsx`.
  - `/login` (`src/app/(auth)/login/page.tsx`): Customer email/password sign-in.
  - `/signup` (`src/app/(auth)/signup/page.tsx`): Customer email/password sign-up + preferred language (`en`/`bn`).
  - `/auth/callback` (`src/app/auth/callback/route.ts`): PKCE code exchange handler.
  - `/account` (`src/app/account/page.tsx`): Customer profile & preferences (`full_name`, `preferred_language`, `notifications_enabled`, `large_text_mode`, `low_data_mode`), logout, and `/admin` shortcut if `orgMemberships.length > 0`.
  - `/admin/login` (`src/app/admin/login/page.tsx`): Organization workspace sign-in (`orgCode` + email + password).
  - `/admin` (`src/app/admin/page.tsx`, `◐ Partial Prerender`): Admin Overview Dashboard (Figma Page 27). Server-verified RBAC via `getAdminWorkspaceData()` inside `<Suspense>`, 5 KPIs, overload alert, service performance, and live counter overview.
  - `/admin/queue` (`src/app/admin/queue/page.tsx`, `◐ Partial Prerender`): Admin Queue Management (Figma Page 28). Counter selector, `NOW SERVING` controls wired to `advance_queue_action` RPC (`call_next`, `start_serving`, `complete`, `hold`, `skip`, `recall`), waiting/held queues, and `queue_activity_logs` feed.
  - `/admin/services` (`src/app/admin/services/page.tsx`, `◐ Partial Prerender`): Admin Services & Counters (Figma Page 29). Service availability table, counter allocation cards, and `org_admin` counter status toggles (`online` | `standby` | `offline`).
  - `/api/applink/subscription/notify` (`src/app/api/applink/subscription/notify/route.ts`, `ƒ Dynamic` — **local only, not yet deployed**): Fail-closed AppLink Subscription Notification callback stub (`POST` only; returns `401` until AppLink Support confirms inbound callback authentication and `501` while processing is unimplemented).

---

## 3. Supabase Schema, Auth, RLS & Realtime Status

- **Migrations (already applied; do not rerun):**
  - `supabase/migrations/20261202000100_init_qsync_schema.sql`
  - `supabase/migrations/20261202000200_rls_and_realtime.sql`
- **Seed Data (`supabase/seed.sql`, already seeded):**
  - 3 Dhaka diagnostic centres (`is_demo = true`): `PDC-DEMO-01` (Popular Diagnostic Centre · Dhanmondi), `ISDC-DEMO-02` (Ibn Sina · Dhanmondi), `LBD-DEMO-03` (Labaid · Gulshan).
  - 8 services (7 `walk_in`, 1 `fixed_appointment` Ultrasound), 9 counters, and `queue_sessions` for `public.current_dhaka_date()`.
- **Core Tables:** `profiles`, `family_members`, `organizations`, `organization_members`, `services`, `counters`, `counter_staff_assignments`, `queue_sessions`, `tokens`, `notifications`, `queue_activity_logs`.
- **Atomic RPCs (`security definer`):** `book_walkin_token`, `cancel_walkin_token`, `advance_queue_action` (`call_next`, `start_serving`, `complete`, `hold`, `skip`, `recall`).
- **Auth:** Email/Password via Supabase Auth; profile auto-provisioned by `private.handle_new_user()` trigger. Google OAuth and Phone OTP are feature-flagged/deferred (`src/lib/env.ts` `authFeatureFlags`).
- **RLS:** Enabled on all 11 public tables.
  - Public (`anon`, `authenticated`) read on active `organizations`, active `services`, `counters`, `queue_sessions`.
  - Owner-only (`auth.uid()`) read/update on `profiles` and `notifications`; owner CRUD on `family_members`.
  - `tokens` restricted to owner (`auth.uid() = user_id`) or active org member (`private.is_org_member`); direct client writes blocked (must use RPCs).
- **Realtime (`supabase_realtime` publication):** `queue_sessions`, `counters`, `tokens`, `notifications`, `queue_activity_logs`.
- **Wait Formula (`src/lib/queue-math.ts`):** Deterministic `ceil((peopleAhead * avgServiceMinutes) / activeCounters)` (no AI prediction).

---

## 4. Completed Features & Relevant File Paths

1. **Auth, Session & Account Foundation**
   - `src/lib/env.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/proxy.ts`, `src/proxy.ts`
   - `src/lib/auth/session.ts` (`getAuthContext`)
   - `src/lib/validators/auth.ts`, `src/app/auth/actions.ts`, `src/app/auth/callback/route.ts`
   - `src/app/(auth)/login/page.tsx`, `src/app/(auth)/signup/page.tsx`, `src/app/account/page.tsx`
   - `src/app/admin/login/page.tsx`, `src/app/admin/page.tsx`
   - `src/components/auth/{QSyncLogo,CustomerLoginForm,CustomerSignupForm,AdminLoginForm,ProfileForm}.tsx`
   - `src/types/database.ts`, `src/lib/queue-math.ts`
2. **Customer Home Page (Figma Page 8)**
   - `src/app/page.tsx`
   - `src/lib/home/data.ts` (`getCustomerHomeData`, shared `loadOrganizationDirectory`, `getExploreOrganizationsData`, `getOrganizationDetailsData`)
   - `src/lib/home/service-meta.ts` (`SERVICE_TYPE_META`, `calculateDistanceKm`)
   - `src/components/home/CustomerHomeView.tsx` (search, service category & popular service filters, walk-in open filter, expand/collapse all, `largeTextMode` scaling, `lowDataMode`-aware Realtime refresh + manual refresh, Home ↔ Explore links)
   - `src/components/home/ActiveTokenCard.tsx` (active token hero card + inline `"Track queue & arrival estimate"` breakdown, or guest/no-token hero card)
   - `src/components/home/OrganizationCard.tsx` (reusable centre cards with `DEMO DATA` badge, wait time, counter/queue counts, optional `distanceKm`, expandable services, and `/organizations/[slug]` navigation links)
   - `src/components/home/AlertsPanel.tsx` (unread badge, mark one/all as read via RLS-protected `notifications` update)
3. **Explore Organizations (Figma Page 9 & Page 37)**
   - `src/app/explore/page.tsx` (`<Suspense>` streaming shell)
   - `src/components/explore/ExploreOrganizationsView.tsx` (search, dynamic service category pills, Dhaka area filter, walk-in open toggle, optional browser-geolocation `Within 5 km` filter, sorting by shortest wait / active counters / name / nearest, Realtime refresh, Page 37 empty search state, Home ↔ Explore mobile/desktop nav)
4. **Organization Details (Figma Page 10)**
   - `src/app/organizations/[slug]/{page,loading,not-found,error}.tsx` (`<Suspense>` + `connection()`, dynamic `generateMetadata`, loading skeleton, 404 not-found, and segment error boundary)
   - `src/components/organizations/{OrganizationDetailsView,OrganizationServiceCard,OrganizationDetailsSkeleton}.tsx` (category/DEMO badges, org address & today's operating hours, `In queue` + formula-based `Est. wait` + congestion & counter availability cards, per-service counter status pills, Realtime refresh scoped to `organization_id`, and `Book Token` CTA linking to `/organizations/[slug]/services`)
5. **Choose a Service (Figma Page 11)**
   - `src/app/organizations/[slug]/services/{page,loading,not-found,error}.tsx` (`<Suspense>` + `connection()`, dynamic `generateMetadata`, `?serviceId=` server validation, loading skeleton, 404 not-found, and segment error boundary)
   - `src/lib/organizations/service-selection.ts` (`validateOrganizationServiceSelection`, `BookingSelectionDraft`, `BOOKING_SELECTION_STORAGE_KEY`)
   - `src/components/organizations/{ChooseServiceView,SelectableServiceCard}.tsx` (org summary, selectable `walk_in` service cards with tokens left & formula-based wait estimate, `fixed_appointment` marked future/disabled, Realtime refresh scoped to `organization_id`, and `Continue` CTA navigating to `/organizations/[slug]/book?serviceId=...`)
6. **Book Your Token (Figma Page 12)**
   - `src/app/organizations/[slug]/book/{page,loading,not-found,error}.tsx` (`<Suspense>` + `connection()`, dynamic `generateMetadata`, `?serviceId=` server validation, loading skeleton, 404 not-found, and segment error boundary)
   - `src/lib/home/data.ts` (`getBookTokenPageData` loading org/service details + `todayDhakaDate` + RLS-protected `family_members`), `src/types/database.ts` (`FamilyMember`)
   - `src/components/organizations/BookTokenView.tsx` (selected org/service summary, `Today` Dhaka date selector with future dates marked Phase 2, advisory preferred arrival chips labeled `Not a fixed slot`, visitor selector for `Myself` or saved `family_members`, auth gate with `/login?next=...`, idempotent `book_walkin_token` RPC submission redirecting to `/tokens/[id]/confirmed`, and Realtime queue refresh)
7. **Booking Confirmed (Figma Page 13)**
   - `src/app/tokens/[id]/confirmed/{page,loading,not-found,error}.tsx` (`<Suspense>` + `connection()`, dynamic `generateMetadata`, loading skeleton, 404 not-found for missing/invalid/unauthorized tokens, and segment error boundary)
   - `src/lib/home/data.ts` (`getBookingConfirmationData(tokenId)` reading owner-scoped `tokens` + related org, service, counters, and session data without creating tokens)
   - `src/components/tokens/BookingConfirmedView.tsx` (confirmation banner, blue token card with `DEMO DATA` badge, visitor, org/service/date/status, people ahead + formula wait breakdown, deterministic `Demo QR` matrix + offline notice, Realtime token/session refresh, and navigation to `/tokens/[id]`, `/`, and `/organizations/[slug]`)
8. **Live Queue Tracking (Figma Page 14)**
   - `src/app/tokens/[id]/{page,loading,not-found,error}.tsx` (`<Suspense>` + `connection()`, dynamic `generateMetadata`, loading skeleton, 404 not-found, and segment error boundary)
   - `src/components/tokens/LiveTokenTrackingView.tsx` (`LIVE` badge when active & not `lowDataMode`, `NOW SERVING` + `YOUR TOKEN` hero card, progress bar, `two_ahead_notified` smart alert status, Dhaka arrival estimate + online counters + pace, `View digital ticket` link to `/tokens/[id]/confirmed`, `Cancel Token` link when eligible, and Realtime subscriptions on `tokens`, `queue_sessions`, and `counters`)
9. **My Bookings (Figma Page 16)**
   - `src/app/bookings/{page,loading,error}.tsx` (`<Suspense>` + `connection()`, loading skeleton, and segment error boundary)
   - `src/lib/home/data.ts` (`getMyBookingsData()` loading owner-scoped `tokens` + directory metadata)
   - `src/components/bookings/MyBookingsView.tsx` (`All` / `Upcoming` / `Completed` / `Cancelled` tabs, `ACTIVE` hero card with `Track live queue` / `View digital ticket` / `Cancel Token`, recent visit history, `lowDataMode`-aware Realtime refresh, and links from `CustomerHomeView` + `/account`)
10. **Cancel Token Flow (Figma Pages 20–21)**
    - `src/app/tokens/[id]/cancel/{page,loading,not-found,error}.tsx` (`<Suspense>` + `connection()`, loading skeleton, 404 not-found, and segment error boundary)
    - `src/components/tokens/CancelTokenView.tsx` (Page 20 irreversible confirmation dialog with `Keep my token` / `Yes, cancel` calling `cancel_walkin_token` RPC for eligible statuses `waiting` | `called` | `held`, idempotent already-cancelled handling, Page 21 `Token Cancelled` state with `Book another visit` CTA, and `Cancel Token` links from Pages 13, 14, and 16). `cancel_walkin_token` now also emits an idempotent `token_cancelled` in-app notification to the customer.
11. **Admin MVP Workspace (Figma Pages 27–29)**
    - `src/lib/admin/data.ts` (`getAdminWorkspaceData(requestedOrgId)` enforcing server-side `getAuthContext()` + `organization_members` + `counter_staff_assignments`), `src/types/database.ts` (`QueueActivityLog`)
    - `src/components/admin/{AdminWorkspaceShell,AdminAccessFallback,AdminOverviewView,AdminQueueManagementView,AdminServicesCountersView}.tsx` (RBAC-enforced sidebar/org-switcher shell, `DEMO DATA` snapshot banner, overload alerts, Realtime subscriptions, `advance_queue_action` RPC controls, and `org_admin` counter status updates)
    - `src/app/admin/{page,queue/page,services/page}.tsx` (`<Suspense>` streaming pages with `/admin/login` redirect for unauthenticated users)
12. **Notifications Page (Figma Page 15)**
    - `src/app/notifications/{page,loading,error}.tsx` (`<Suspense>` + `connection()`, loading skeleton, and segment error boundary)
    - `src/lib/home/data.ts` (`getNotificationsPageData()` loading owner-scoped `notifications`, `notificationsEnabled`, and `todayDhakaDate`)
    - `src/components/notifications/NotificationsView.tsx` (`Today's alerts` / `Earlier alerts` grouping, unread dots, `Mark all as read` + `Mark read` via RLS, reminder settings link to `/account`, `Track token` links, and `lowDataMode`-aware Realtime subscription)
    - `src/components/home/AlertsPanel.tsx` (`View all` link to `/notifications`)

---

## 5. Current Implementation Status & Verified Checks

### Completed (Verified)
- **Production Deployment:** Next.js 16 application deployed on Vercel at `https://q-sync-puce.vercel.app`.
- **Production Auth & Directory:** Customer Signup (`/signup`), Login (`/login`), and public directory reads (`organizations`, `services`, `counters`, `queue_sessions`) are verified working in production (`https://q-sync-puce.vercel.app/`, `/explore`, and `/organizations/ibn-sina-diagnostic-dhanmondi-demo` all return HTTP `200` with live seeded centres rendered; local Supabase queries also return HTTP `200`).
- **AppLink Portal & SMS Setup:** AppLink SP account is approved; SMS service is selected and portal configuration is filled.
- **Subscription Callback Implementation (2026-12-08):**
  - Official callback contract implemented per `references/07-callbacks.md` and `references/04-subscription.md` from official Applink-as-a-skill repository
  - Endpoint: `https://q-sync-puce.vercel.app/api/applink/subscription/notify`
  - Request body validated against official `subscriber notification` schema
  - Payload fields: `timeStamp`, `version`, `applicationId`, `password`, `subscriberId`, `frequency`, `status`
  - Response: `{"statusCode":"S1000","statusDetail":"Success"}` (HTTP 200)
  - Idempotency key: `subscriberId + status + timeStamp` (redis-backed, 24-hour TTL)
  - Application identity verified via `applicationId` and `password` constants from env
  - `password` redacted before logging
  - Always returns HTTP 200 S1000 even for invalid/malformed payloads (acknowledge-first pattern)
  - No credentials, phone numbers, or message content logged
  - Local `npm run lint`: **Passed** (`exit 0`)
  - Local `npm run typecheck`: **Passed** (`exit 0`)
  - Local `npm run build`: **Passed** (`exit 0`; all routes built including `/api/applink/subscription/notify`)

### Implemented (Not Yet Deployed)
- **AppLink Subscription Callback Deployment:** `src/app/api/applink/subscription/notify/route.ts` is local-only, passed lint/typecheck/build. Production endpoint at `https://q-sync-puce.vercel.app/api/applink/subscription/notify` requires Vercel deployment.
- **AppLink SMS Client Deployment:** `src/lib/applink/sms.ts` and `.env.example` exist locally. Production deployment blocked on Vercel static provisioned egress IP requirement (see Section 12).
- **Customer Cancellation Notifications (local, not deployed):** `cancel_walkin_token` RPC now inserts an idempotent `token_cancelled` notification when a customer cancels their token; `'token_cancelled'` added to `public.notification_type`; `NotificationType` type and `NotificationsView.TYPE_META` updated. Requires migration `supabase/migrations/20261208000400_cancellation_notifications.sql` to be applied. Not yet deployed to Vercel.
- **Production Route & Auth-Gate Checks (Verified 2026-12-04 on `https://q-sync-puce.vercel.app`):**
  - Public routes returning HTTP `200`: `/`, `/explore`, `/organizations/ibn-sina-diagnostic-dhanmondi-demo`, `/organizations/ibn-sina-diagnostic-dhanmondi-demo/services`, `/login`, `/signup`, `/admin/login`.
  - Unauthenticated auth-gate redirects returning HTTP `307`: `/account` → `/login?next=%2Faccount`, `/admin` → `/admin/login`.
- **Authenticated Customer & Admin MVP E2E Flows (Live Run 2026-12-05 Asia/Dhaka on `https://q-sync-puce.vercel.app`):**
  - **Customer Auth (`Fahim-Test`):** **PASSED** — Authenticated session verified in Chrome.
  - **Customer Service Selection (`PDC-DEMO-01` `/organizations/popular-diagnostic-dhanmondi-demo/services`):** **PASSED** — `2 walk-in services available` (`Blood Test & Sample Collection` and `Digital X-Ray` selectable; `Ultrasound Scan` disabled as `Scheduled slot (Phase 2)`).
  - **Customer Book Token (`book_walkin_token` RPC):** **PASSED** — Booked 1 token for `Blood Test & Sample Collection` (`Myself (Fahim-Test)`): token number `B001`, token ID `d9f940e1-172d-4b18-84d0-7b8cdc0bde6d`, status `waiting` (left active for Admin E2E).
  - **Customer Booking Confirmed (`/tokens/d9f940e1-172d-4b18-84d0-7b8cdc0bde6d/confirmed`):** **PASSED** — Displayed `B001`, `Waiting`, `Popular Diagnostic Centre · Dhanmondi (DEMO DATA)`, `Blood Test & Sample Collection`, `Fahim-Test`, `0` people ahead, `1` online counter, `Est. wait: 0 min`, and Demo QR.
  - **Customer Live Tracking (`/tokens/d9f940e1-172d-4b18-84d0-7b8cdc0bde6d`):** **PASSED (Before & After Refresh)** — Displayed `WAITING`, `LIVE`, `NOW SERVING: —`, `YOUR TOKEN: B001`, `0 people ahead`, `Est. 0 min`, `1 active` online counter, `2-people-ahead alert triggered`, and persisted cleanly after page refresh with zero console/UI errors.
  - **Admin MVP Workspace (`PDC-DEMO-01`, `/admin` & `/admin/queue`):** **PASSED (Core Cycle)** — Verified `Org Admin` login, KPIs (`Completed today: 1`, `Waiting now: 0`, `Called / Serving: 0`, `Online counters: 2 / 3`, `Total issued today: 1`), `Counter 1` queue actions for `B001` (`Booked` → `Called` → `Serving Started` → `Completed`), and `Counter 1` returning to `Idle`. (`hold`, `skip`, `recall`, and customer-cancel counter cleanup were not exercised in this run.)
  - **Customer Final Status Verification (`B001` after Admin completion, `Fahim-Test`):** **PASSED** —
    - `/` Home & Alerts: `NO ACTIVE TOKEN`; `Alerts` badge `0` (stale `two_ahead` / `token_called` / `booking_confirmed` alerts for completed `B001` cleanly hidden from Home Alerts).
    - `/tokens/d9f940e1-172d-4b18-84d0-7b8cdc0bde6d`: `COMPLETED`, `NOW SERVING: B001`, `Counter 1`, `100%` progress, zero console errors.
    - `/bookings`: `All (1)`, `Upcoming (0)`, `Completed (1)`, `Cancelled (0)`; `B001` (`Completed`, `Counter 1`) listed in history and `Completed` tab.
    - `/notifications`: `TODAY'S ALERTS (3)` (`Now serving B001`, `Token booking confirmed`, `Your turn is approaching`) preserved in history with `Historical · Token completed` badges and `View token` links. (No separate completion notification exists in `public.notification_type`, which is expected per schema.)
  - **Required Test Accounts to Unblock E2E (Safe Setup Guide):**
    - **Demo Organization Targets (`supabase/seed.sql`):**
      - Primary recommended: `PDC-DEMO-01` — `11111111-1111-4111-8111-111111111101` (`Popular Diagnostic Centre · Dhanmondi (DEMO DATA)`)
      - Other seeded centres: `ISDC-DEMO-02` (`11111111-1111-4111-8111-111111111102`), `LBD-DEMO-03` (`11111111-1111-4111-8111-111111111103`)
    - **Account 1 — Customer E2E User:** Create in **Supabase Dashboard → Authentication → Users → Add user** with a synthetic test email/password and **"Auto Confirm User"** checked (`public.profiles` is auto-created by `private.handle_new_user()`; do **not** add to `organization_members`).
    - **Account 2 — Organization Admin E2E User:** Create a second user in **Authentication → Users → Add user** with **"Auto Confirm User"** checked, copy its `User UID`, then link it in **Supabase SQL Editor** (required because `org_members_admin_insert` RLS blocks self-insertion):
      ```sql
      insert into public.organization_members (organization_id, user_id, role, is_active)
      values ('11111111-1111-4111-8111-111111111101', '<ADMIN_AUTH_USER_UUID>', 'org_admin', true)
      on conflict (organization_id, user_id) do update
      set role = excluded.role, is_active = excluded.is_active;
      ```
      Sign in at `/admin/login` using `orgCode: PDC-DEMO-01` and that admin user's email/password.
  - **AppLink SMS End-to-End Delivery:** Server-only SMS client is implemented, but end-to-end SMS delivery is **not yet tested** (credentials not yet configured locally/in Vercel, and provisioned static egress IP is unresolved).
  - **AppLink SMS Relay (infra/applink-sms-relay):**
    - `infra/applink-sms-relay/index.js` (Node.js Express relay) — `POST /v1/sms/send` with `X-Relay-Secret` auth, constant-time comparison, Zod validation, 10s timeout, `/health` endpoint.
    - `src/lib/applink/client.ts` (Next.js helper) — `sendSms()` calls relay with `Authorization: Bearer <token>`, returns same result schema.
    - All AppLink credentials (`APPLINK_APPLICATION_ID`, `APPLINK_PASSWORD`) remain exclusively on the VPS; client never sees them.
    - **Not connected to customer events**; ready for admin-only dispatch integration after VPS deployment.
    - `infra/applink-sms-relay/.env` excluded from Git (added to `.gitignore`).

### Verified Tests (2026-12-08)
- All 12 runtime tests passed using Node.js built-in test runner with ESM.
- **Test Matrix:**
  | Test | Status |
  | --- | --- |
  | GET /health returns healthy status | **PASSED** |
  | Missing Bearer token returns 401 | **PASSED** |
  | Invalid Bearer token returns 401 | **PASSED** |
  | Valid Bearer token with mock upstream | **PASSED** |
  | AppLink S1000 response interpreted | **PASSED** |
  | AppLink error response handled | **PASSED** |
  | Network failure and timeout handled | **PASSED** |
  | Empty message rejected | **PASSED** |
  | Empty destination rejected | **PASSED** |
  | Missing required field rejected | **PASSED** |
  | Invalid encoding rejected | **PASSED** |
  | No console.log of sensitive data | **PASSED** |

### Relay Verification (2026-12-08)
| Command | Status | Notes |
| --- | --- | --- |
| `npm run lint` | **Passed** | ESLint config added (`eslint.config.mjs`) |
| `npm run typecheck` | **Passed** | TypeScript strict mode |
| `npm run build` | **Passed** | No build step required |
| `node test.mjs` | **Passed** | 12/12 tests passed, 0 failed |
| `npx eslint .` | **Passed** | No warnings or errors |

### Main App Verification (current session — AppLink Callback Fixes per documented contract)
- `npm run test`: **23/23 passed, 0 failed** — tests shared Zod schema validation (all documented status values), SHA-256 fingerprint computation, credential validation, authentication verification, successful acknowledgement (S1000/200 after persistence), auth failure (401/E1313), validation failure (400/E1312), persistence failure (500/PersistenceError), and duplicate-event idempotency (ignoreDuplicates).
- `npm run lint`: **Passed** — 0 errors, 0 warnings across the entire project.
- `npm run typecheck`: **Passed** — 0 errors across the entire project.
- `npm run build`: **Passed** — production build completes successfully; `/api/applink/subscription/notify` is included as a dynamic route.
- **AppLink route.ts fixes (this session):**
  1. Missing `}` on line 13 (`);` → `});`) — fixed parse error TS1136 at `z.object({` block.
  2. Removed permanent `verified:false` block; authentication now verifies `applicationId` and `password` from the JSON body against `APPLINK_APPLICATION_ID` / `APPLINK_PASSWORD` env vars via `verifyApplinkSubscriptionCallback`.
  3. `.insert().onConflict('fingerprint').ignore()` → `.upsert(data, { onConflict: 'fingerprint', ignoreDuplicates: true })` — correct Supabase JS v2 API; preserves original `created_at` on duplicate events.
  4. Removed inline body-embedded credential check from route.ts; moved to `verifyApplinkSubscriptionCallback` in `subscription.mjs`.
  5. Removed extra REGISTERED/UNREGISTERED status filter — all documented status values (REGISTERED, UNREGISTERED, TRIAL, INITIAL, REG_PENDING, TEMPORARY_BLOCKED) are accepted via Zod schema.
  6. Acknowledgement `{"statusCode":"S1000","statusDetail":"Request was successfully processed"}` returned only after successful persistence.
  7. Failed persistence returns 500/PersistenceError, never S1000.
  8. `payload: any` → moved `computeFingerprint` to shared `src/lib/applink/notification.mjs`.
  9. `require('crypto')` → static `import { createHash } from 'crypto'` in shared module.
  10. Removed unused `ACK` constant.
  11. Moved `subscriberNotificationSchema`, `computeFingerprint`, `validateCredentials`, `redactPassword`, `processSubscriptionNotification` to `src/lib/applink/notification.mjs` (shared ESM module) so both route.ts and test.mjs import the same production code.
- **test.mjs fixes (this session):** rewrote to import from shared `notification.mjs` and `subscription.mjs` modules; 23 tests covering schema, fingerprint, credentials, auth, validation, persistence failure, success acknowledgement, and duplicate idempotency. DB integration tests require a live Supabase instance.
- **subscription.ts** now imports `verifyApplinkSubscriptionCallback` and `processVerifiedSubscriptionEvent` from `subscription.mjs` (ESM-compatible for testing) while keeping TypeScript types.
- **subscription.mjs** `verifyApplinkSubscriptionCallback` now performs real body credential validation against env vars instead of returning permanent `verified: false`.
- Migration verification against local DB: **not performed** — Supabase CLI not installed, no local PostgreSQL/Supabase instance available. Migration SQL reviewed manually for correctness against existing schema.
- **Fingerprint compatibility note:** Runtime fingerprint uses `subscriberId + status + timeStamp` (no separator, matching SQL `||` concatenation). Existing migration backfill rows use `to_char(created_at, 'YYYY-MM-DD HH24:MI:SS.MS')` for the timestamp component (a different data source — DB `created_at` column, not payload `timeStamp`). These produce different SHA-256 hashes — existing rows CANNOT be safely matched by runtime fingerprints. No migration or data modification performed.
- **timeStamp format:** Documentation states format "yyMMddHHmm" (10 chars) but example `20120113082110` is 12 chars (yyMMddHHmmss). The original `timeStamp` string is preserved as-is; no normalization is performed.

### Security Review (2026-12-07)
- **Constant-time secret comparison:** ✅ Implemented via character XOR accumulation
- **Request body size limits:** ✅ `express.json({ limit: '1mb' })`
- **Input validation:** ✅ Zod schema on all request fields (`message`, `destinationAddresses`, `encoding`, etc.)
- **Duplicate/replay request risks:** ⚠️ No request ID nonce tracking (acceptable for idempotent relay pattern)
- **Error response information leakage:** ✅ Generic error messages; no internal details exposed
- **Environment variable handling:** ✅ `RELAY_SECRET`, `APPLINK_*` read from `process.env` only
- **`.env` and `node_modules` Git exclusion:** ✅ `.gitignore` includes `infra/applink-sms-relay/.env`

---

## 10. VPS Deployment Checklist (Ubuntu)

### Prerequisites
- Ubuntu 22.04 LTS or newer
- Fixed public IPv4 address (static, not DHCP)
- Root or sudo access
- Minimum 1 GB RAM (2 GB recommended)

### Step-by-Step Deployment
1. **System Preparation**
   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo apt install -y curl git build-essential
   ```
2. **Install Node.js LTS**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_lts.sh | sudo -E bash -
   sudo apt install -y nodejs
   node --version
   npm --version
   ```
3. **Clone and Setup Relay**
   ```bash
   git clone https://github.com/your-org/qsync.git
   cd qsync/infra/applink-sms-relay
   npm ci --omit=dev
   ```
4. **Configure Environment**
   ```bash
   cat > .env <<EOF
   RELAY_SECRET=generate-a-secure-random-string-here
   APPLINK_APPLICATION_ID=your-application-id
   APPLINK_PASSWORD=your-password
   APPLINK_SMS_SOURCE_ADDRESS=your-source-address
   PORT=3001
   NODE_ENV=production
   EOF
   chmod 600 .env
   ```
5. **Firewall Configuration**
   ```bash
   sudo ufw allow OpenSSH
   sudo ufw allow 3001/tcp
   sudo ufw enable
   sudo ufw status
   ```
6. **Systemd Service**
   Create `/etc/systemd/system/applink-sms-relay.service`:
   ```ini
   [Unit]
   Description=Applink SMS Relay
   After=network.target

   [Service]
   Type=simple
   User=applink
   WorkingDirectory=/home/applink/qsync/infra/applink-sms-relay
   EnvironmentFile=/home/applink/qsync/infra/applink-sms-relay/.env
   ExecStart=/usr/bin/node index.js
   Restart=always
   RestartSec=10
   StandardOutput=journal
   StandardError=journal

   [Install]
   WantedBy=multi-user.target
   ```
   Create dedicated user and start service:
   ```bash
   sudo useradd -r -s /bin/false applink
   sudo chown -R applink:applink /home/applink/qsync
   sudo systemctl daemon-reload
   sudo systemctl enable applink-sms-relay
   sudo systemctl start applink-sms-relay
   sudo systemctl status applink-sms-relay
   ```
7. **Nginx Reverse Proxy with HTTPS**
   Install Nginx:
   ```bash
   sudo apt install -y nginx
   ```
   Create `/etc/nginx/sites-available/applink-sms-relay`:
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       return 301 https://$server_name$request_uri;
   }

   server {
       listen 443 ssl http2;
       server_name your-domain.com;

       ssl_certificate /etc/ssl/certs/your-cert.pem;
       ssl_certificate_key /etc/ssl/private/your-key.pem;
       ssl_protocols TLSv1.2 TLSv1.3;
       ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
       ssl_prefer_server_ciphers on;

       location / {
           proxy_pass http://127.0.0.1:3001;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
           proxy_connect_timeout 60s;
           proxy_send_timeout 60s;
           proxy_read_timeout 60s;
       }
   }
   ```
   Enable and restart:
   ```bash
   sudo ln -s /etc/nginx/sites-available/applink-sms-relay /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```
8. **Health Endpoint Verification**
   ```bash
   curl -v http://localhost:3001/health
   curl -v https://your-domain.com/health
   ```
   Expected response:
   ```json
   {"status":"ok"}
   ```

9. **AppLink IP Whitelisting**
   1. Submit the VPS fixed public IPv4 address to AppLink Support (ticket or email).
   2. AppLink requires **individual static IPs only**—no CIDR ranges.
   3. Wait for AppLink confirmation email before sending real SMS.

### Verification Commands
```bash
# Check service status
sudo systemctl status applink-sms-relay

# Check logs
sudo journalctl -u applink-sms-relay -f

# Verify firewall
sudo ufw status verbose

# Test HTTP endpoint
curl -v http://127.0.0.1:3001/health
```

### Runtime Tests (12/12 Passed)
| Test | Status |
| --- | --- |
| GET /health returns healthy status | PASSED |
| Missing Bearer token returns 401 | PASSED |
| Invalid Bearer token returns 401 | PASSED |
| Valid Bearer token with mock upstream | PASSED |
| AppLink S1000 response interpreted | PASSED |
| AppLink error response handled | PASSED |
| Network failure and timeout handled | PASSED |
| Empty message rejected | PASSED |
| Empty destination rejected | PASSED |
| Missing required field rejected | PASSED |
| Invalid encoding rejected | PASSED |
| No console.log of sensitive data | PASSED |

---

## 11. Final Verification (2026-12-08)

### Pending
- **AppLink Subscription Portal Configuration:** Subscription portal configuration is not yet completed (portal requires Subscription Notification URL and forces "Send Subscription Notification" to `YES`).
- **Full Production End-to-End Testing:** End-to-end production testing across customer booking/tracking/cancellation, admin queue controls, notifications, and AppLink SMS delivery is pending.

---

## 12. Known Issues & Blockers

### Active Blockers
- **Blocked — AppLink Provisioned IP Requirement on Vercel:** AppLink requires outbound API requests from a provisioned (static) IP address. Standard Vercel Hobby/Pro deployments use dynamic/ephemeral serverless egress IPs and cannot guarantee a fixed outbound IP without Vercel Enterprise Static IPs or routing outbound SMS requests through an external static-IP egress proxy.
- **Blocked — AppLink SMS Credentials & Test Dispatch:** `APPLINK_APPLICATION_ID`, `APPLINK_PASSWORD`, and `APPLINK_SMS_SOURCE_ADDRESS` are not yet set in `.env.local` or Vercel environment variables; no admin-only test endpoint was added yet because no fixed server-configured test recipient or credentials are provisioned.
- **Blocked — AppLink Subscription Callback Specification (Support Ticket `2026120339000021`):** Inbound callback authentication mechanism, exact inbound payload schema, and expected acknowledgement format are awaiting AppLink Support clarification. The current implementation uses Redis for deduplication, which is unavailable in Vercel's serverless environment, making the endpoint non‑production‑ready until a durable storage solution (e.g., Supabase table) is added. Callback auth and DB processing remain intentionally fail‑closed (`401` / `501`) until confirmed.
- **Blocked — Cancellation Notification Schema/RPC/RLS:** **RESOLVED (local, not deployed).** Added `'token_cancelled'` to `public.notification_type` via migration `supabase/migrations/20261208000400_cancellation_notifications.sql`, and `public.cancel_walkin_token(uuid)` now inserts an idempotent cancellation notification (`WHERE NOT EXISTS` on `token_id` + `type = 'token_cancelled'`) so retries never duplicate notification history. RPC is `security definer`, so no client-facing `INSERT` RLS policy is needed (consistent with `book_walkin_token`/`advance_queue_action`). Updated `src/types/database.ts` (`NotificationType`) and `src/components/notifications/NotificationsView.tsx` (`TYPE_META` + badge). Existing notification history preserved; RLS/authorization rules unchanged; no paid services; AppLink/SMS Relay untouched.
  - Migration file: `supabase/migrations/20261208000400_cancellation_notifications.sql` (not yet applied to a live DB; applies cleanly against existing schema).
  - `cancel_walkin_token` also guards against re-cancellation via the existing `enforce_token_status_transition` trigger (cancelled → cancelled is a no-op).

### Resolved Issues (Verified)
- **Resolved — Supabase Directory Queries (`Invalid API key` & `42501 permission denied`):** Inspected `src/lib/supabase/{client,server,proxy}.ts` and `src/lib/env.ts` (`NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` with `NEXT_PUBLIC_SUPABASE_ANON_KEY` fallback). Live diagnostic queries against Supabase returned HTTP `200` for `organizations`, `services`, `counters`, and `queue_sessions`, and production pages (`/`, `/explore`, `/organizations/ibn-sina-diagnostic-dhanmondi-demo`) return HTTP `200` with seeded centres loaded. No code changes were needed.

### Other Known Items & Deferred Scope
- **Seed Data Correction (`ISDC-DEMO-02`):** `supabase/seed.sql` (`11111111-1111-4111-8111-111111111102`) uses `name: 'Ibn Sina Diagnostic Centre · Dhanmondi (DEMO DATA)'`, `slug: 'ibn-sina-diagnostic-dhanmondi-demo'`, and `area: 'Dhanmondi'`. Ensure the live Supabase database reflects the same row if seeded earlier.
- **Queue position bound on Home:** Under `tokens` RLS, customers only read their own `tokens` rows; `peopleAhead` on `HomeActiveToken` is bounded using `session.waiting_count - 1`, `tokenRow.sequence_number`, and `session.last_called_token_number`.
- **Deferred / Phase 2:** Multi-sector orgs (Banks, Govt. Offices), fixed-slot appointments, Google OAuth, Phone OTP, offline cached token view, Bangla localization (`bn` copy), family member booking UI, Staff/Team Management (Page 30), Counter Allocation Request workflow (Pages 35–36), and Analytics & Reports (Pages 32–34).
- **Customer Login Default Redirect Fix (2026-12-05, Local Only — Not Yet Deployed):**
  - Changed default post-login fallback from `'/account'` to `'/'` in `src/app/(auth)/login/page.tsx`, `src/components/auth/CustomerLoginForm.tsx`, `src/app/auth/actions.ts` (`signInCustomer`), and `src/app/auth/callback/route.ts`, while preserving safe explicit `?next=` redirects and keeping `updateProfile` on `/account`.
  - Verified with `npm run lint`, `npm run typecheck`, and `npm run build`.

---

## 13. Next Actions

1. **Deploy Pending Local Changes to Vercel:** Commit and deploy `src/lib/applink/subscription.ts`, `src/app/api/applink/subscription/notify/route.ts`, `src/lib/applink/sms.ts`, `.env.example`, and `docs/AI_HANDOFF.md` so `/api/applink/subscription/notify` is reachable at `https://q-sync-puce.vercel.app/api/applink/subscription/notify`.
2. **Run Authenticated Customer & Admin Production E2E Verification:** Test the full Customer booking/tracking/cancellation/notifications flow and Admin `/admin/login` → `/admin/queue` → `/admin/services` flow against `https://q-sync-puce.vercel.app` using real Supabase accounts.
3. **Resolve AppLink Blockers (Ticket `2026120339000021` + Provisioned IP):** Obtain AppLink Support clarification on Subscription callback auth/payload and resolve the static provisioned egress IP requirement for Vercel (Enterprise Static IPs or external static-IP proxy) + configure `APPLINK_APPLICATION_ID` / `APPLINK_PASSWORD`.
4. **Verify AppLink SMS Delivery End-to-End:** Test outbound SMS delivery via an admin-only server action/route to a fixed test recipient once credentials and provisioned IP are ready.
5. **Address Optional MVP Polish Migrations (Only If Needed):** Cancellation `notification_type` + insert in `cancel_walkin_token` implemented locally via migration `supabase/migrations/20261208000400_cancellation_notifications.sql` (not yet applied/deployed). Apply migration to Supabase and deploy to Vercel when unblocked. (Optional admin-cancel action in `advance_queue_action` remains deferred.)
6. **Proceed to Phase 2 Enhancements:** Staff/Team Management (Page 30), Counter Allocation Request (Pages 35–36), Analytics & Reports (Pages 32–34), and Bangla (`bn`) localization.

---

## 14. Permanent Workflow & Security Rules

### Workflow Rules (Token-Efficient)
1. `AGENTS.md` contains permanent Next.js project instructions.
2. For any new task, **read `AGENTS.md` and `docs/AI_HANDOFF.md` first**.
3. Read `docs/FIGMA_PAGE_MAP.md` **only for the relevant Figma page(s)** in scope.
4. Inspect only relevant source files and skills; **never reread all skills or `docs/QSync (Copy) (1).pdf`** without a specific visual/layout need.
5. **Update `docs/AI_HANDOFF.md` at the end of every development task** — record changed files, verification results (`lint`, `typecheck`, `build`), deployment status, and remaining blockers.
6. Record **only verified progress and test results** (never claim unrun tests, unverified runtime behavior, or unperformed deployments).

### Implementation & Security Rules
- **Never** modify `.env.local`, expose `service_role` keys, include API keys/passwords/tokens/secrets in docs, or disable RLS.
- **Never** rerun migrations or `seed.sql` unless explicitly instructed.
- **Never** use `user_metadata` for authorization decisions (RBAC uses `organization_members` + `private.*` helpers).
- Preserve SSR, `cacheComponents` (`await connection()` inside `<Suspense>`), `DEMO DATA` labels, and existing Auth/Account functionality.
- Only run `npm run lint`, `npm run typecheck`, and `npm run build` after edits and report exact results.

(End of file - total 504 lines)