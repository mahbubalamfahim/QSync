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
   - `src/components/tokens/CancelTokenView.tsx` (Page 20 irreversible confirmation dialog with `Keep my token` / `Yes, cancel` calling `cancel_walkin_token` RPC for eligible statuses `waiting` | `called` | `held`, idempotent already-cancelled handling, Page 21 `Token Cancelled` state with `Book another visit` CTA, and `Cancel Token` links from Pages 13, 14, and 16)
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

- Customer signup/login and `/account` foundation are implemented; profile preferences save and persist across refresh.
- Customer Home Page (Figma Page 8) is implemented with server-side error logging and distinct load-error vs empty-directory vs empty-filter UI states.
- Explore Organizations (Figma Page 9 + Page 37 empty search state) is implemented at `/explore`, sharing the Supabase directory loader and `OrganizationCard` with Home, with bidirectional Home ↔ Explore navigation.
- Organization Details (Figma Page 10) is implemented at `/organizations/[slug]` with `OrganizationCard` navigation from `/` and `/explore`, formula-based wait estimates, counter availability, Realtime updates, loading/error/not-found states, and a live `Book Token` link to Page 11.
- Choose a Service (Figma Page 11, `1 of 2`) is implemented at `/organizations/[slug]/services` with org-scoped active service validation, `walk_in` tokens left & formula wait display, `fixed_appointment` future-feature marking, `Continue` navigation to Page 12 (`?serviceId=` + `sessionStorage`), and loading/error/not-found states.
- Book Your Token (Figma Page 12, `2 of 2`) is implemented at `/organizations/[slug]/book` with today-only `Asia/Dhaka` walk-in booking, advisory arrival chips, `Myself` / `family_members` visitor selector, auth gate, idempotent `book_walkin_token` RPC call, and redirect to `/tokens/[id]/confirmed`.
- Booking Confirmed (Figma Page 13) is implemented at `/tokens/[id]/confirmed` as a read-only, owner-scoped confirmation page with `Demo QR`, people ahead + formula wait breakdown, Realtime updates, `Track live queue` link to `/tokens/[id]`, and safe handling for unauthenticated, invalid, or unauthorized token IDs.
- Live Queue Tracking (Figma Page 14) is implemented at `/tokens/[id]` reusing `getBookingConfirmationData()` with `LIVE` indicator, `NOW SERVING` / `YOUR TOKEN`, progress bar, `two_ahead_notified` smart alert status, formula-based arrival estimate, `lowDataMode`-aware Realtime updates, and `View digital ticket` link back to `/tokens/[id]/confirmed`.
- My Bookings (Figma Page 16) is implemented at `/bookings` with `All` / `Upcoming` / `Completed` / `Cancelled` tabs, `ACTIVE` hero card, recent history, `lowDataMode`-aware Realtime refresh, and header links from `/` and `/account`.
- Cancel Token (Figma Pages 20–21) is implemented at `/tokens/[id]/cancel` using `canTransitionTokenStatus(..., 'cancelled')` and the atomic `cancel_walkin_token` RPC with idempotent already-cancelled handling and `Cancel Token` links from Pages 13, 14, and 16.
- Admin MVP (Figma Pages 27–29) is implemented at `/admin`, `/admin/queue`, and `/admin/services` with server-side RBAC (`getAdminWorkspaceData`), Realtime updates, `advance_queue_action` RPC queue controls, and `org_admin` counter status management.
- Notifications (Figma Page 15) is implemented at `/notifications` with `Today's alerts` / `Earlier alerts` grouping, `Mark all as read` and per-item `Mark read` via `notifications` RLS, reminder settings status/link to `/account`, `lowDataMode`-aware Realtime updates (listening to both `notifications` and `tokens`), historical marking (`Historical · Token cancelled` / `Completed` / `Skipped`) for inactive tokens, and a `View all` link from `AlertsPanel.tsx`.
- Stale Home Alerts filtering is implemented in `getCustomerHomeData()`: queue reminders (`two_ahead`, `token_called`, `token_held`, `booking_confirmed`) linked to cancelled or inactive tokens are hidden from Home `AlertsPanel.tsx` (and `token_skipped` is hidden when cancelled), preventing stale `"Your turn is approaching"` alerts after cancellation.
- **Latest Verified Checks (passed after final edits):**
  - `npm run lint`: **Passed** (`exit 0`)
  - `npm run typecheck`: **Passed** (`exit 0`)
  - `npm run build`: **Passed** (`exit 0`; all customer & admin routes including `/notifications`, `/admin`, `/admin/queue`, `/admin/services` built as `◐ Partial Prerender`)

---

## 6. Known Issues & Unverified Items

- **Seed Data Correction (`ISDC-DEMO-02`):** Updated `supabase/seed.sql` (`11111111-1111-4111-8111-111111111102`) to `name: 'Ibn Sina Diagnostic Centre · Dhanmondi (DEMO DATA)'`, `slug: 'ibn-sina-diagnostic-dhanmondi-demo'`, and `area: 'Dhanmondi'` (keeping `House 48, Road 9/A, Satmasjid Road, Dhaka 1209` and `23.7433, 90.3717` unchanged). Note: the live Supabase database still needs the corresponding `UPDATE` SQL executed if already seeded.
- **Live DB Block (`42501 permission denied`) — Pending User SQL Approval:** Live diagnostic queries against Supabase confirmed `code: "42501" — permission denied for table ...` on `public.organizations`, `public.services`, `public.counters`, and `public.queue_sessions` unless least-privilege `GRANT` statements for `anon`/`authenticated` have been applied in Supabase SQL Editor.
- **Cancellation Notification Schema/RPC Blocker:** `public.notification_type` (`booking_confirmed`, `two_ahead`, `token_called`, `token_held`, `token_skipped`, `announcement`) does not include a cancellation type, `public.cancel_walkin_token(uuid)` does not insert a row into `public.notifications`, and `notifications` RLS only grants `SELECT`/`UPDATE` to `authenticated` (no `INSERT`). Creating a cancellation notification requires a future schema/RPC migration.
- **Pending verification:** Live browser testing of `/`, `/explore`, `/organizations/[slug]`, `/organizations/[slug]/services`, and `/organizations/[slug]/book` once the `GRANT` SQL is confirmed applied (3 seeded centres load, search/category/area/sort/5 km geolocation filters, org details + 404 not-found, service selection + `book_walkin_token` RPC flow, signed-in active token card, Realtime auto-refresh, Alerts mark-as-read persistence, responsive checks at 320px/768px/1024px/1440px).
- **Queue position bound on Home:** Under `tokens` RLS, customers only read their own `tokens` rows; `peopleAhead` on `HomeActiveToken` is bounded using `session.waiting_count - 1`, `tokenRow.sequence_number`, and `session.last_called_token_number` (exact server-side rank would require a dedicated future RPC if ever needed).
- **Deferred / Phase 2:** Multi-sector orgs (Banks, Govt. Offices), fixed-slot appointments, Google OAuth, Phone OTP, offline cached token view, Bangla localization (`bn` copy), family member booking UI, and admin queue/analytics screens.

---

## 7. Next Recommended Task

1. **First:** End-to-end live browser & Supabase verification of the full Customer MVP (`/`, `/explore`, `/organizations/[slug]`, `/organizations/[slug]/services`, `/organizations/[slug]/book`, `/tokens/[id]/confirmed`, `/tokens/[id]`, `/tokens/[id]/cancel`, `/bookings`, `/notifications`) and Admin MVP (`/admin/login`, `/admin`, `/admin/queue`, `/admin/services`).
2. **Then:** **Phase 2 Enhancements** (as prioritized):
   - Staff/Team Management (Page 30), Counter Allocation Request workflow (Pages 35–36), Analytics & Reports (Pages 32–34), Bangla (`bn`) localization, and AppLink SMS/Subscription integration once AppLink support confirms the webhook contract.

---

## 8. Permanent Workflow & Security Rules

### Workflow Rules (Token-Efficient)
1. `AGENTS.md` contains permanent Next.js project instructions.
2. For any new task, **read `AGENTS.md` and `docs/AI_HANDOFF.md` first**.
3. Read `docs/FIGMA_PAGE_MAP.md` **only for the relevant Figma page(s)** in scope.
4. Inspect only relevant source files and skills; **never reread all skills or `docs/QSync (Copy) (1).pdf`** without a specific visual/layout need.
5. **Update `docs/AI_HANDOFF.md`** after each completed task.
6. Record **only verified progress and test results** (never claim unrun tests or unverified runtime behavior).

### Implementation & Security Rules
- **Never** modify `.env.local`, expose `service_role` keys, or disable RLS.
- **Never** rerun migrations or `seed.sql` unless explicitly instructed.
- **Never** use `user_metadata` for authorization decisions (RBAC uses `organization_members` + `private.*` helpers).
- Preserve SSR, `cacheComponents` (`await connection()` inside `<Suspense>`), `DEMO DATA` labels, and existing Auth/Account functionality.
- Only run `npm run lint`, `npm run typecheck`, and `npm run build` after edits and report exact results.
