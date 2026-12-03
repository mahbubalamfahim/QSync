# QSync — Figma Page Map (37 Pages)

> Concise reference for `docs/QSync (Copy) (1).pdf`. Read **only** the entry for the page you are implementing.
>
> **Legend:** `MVP` = Diagnostic Centres walk-in MVP scope · `Phase 2` = Deferred beyond MVP.

| Page | Title | Purpose & Key UI Requirements | Scope & Status |
|---|---|---|---|
| **1** | Splash Screen | Branded blue splash (`QSync`, `YOUR TIME, REIMAGINED`). | `Phase 2` (native/PWA splash) |
| **2** | Onboarding 1 — Book Your Token Anytime | Token card illustration (`A025`), Skip / Continue CTA. | `Phase 2` |
| **3** | Onboarding 2 — Track Your Queue Live | Live queue preview (`A019`, people ahead, est. wait), Skip / Continue. | `Phase 2` |
| **4** | Onboarding 3 — Save Time with Smart Notifications | "2 people ahead" notification preview, Get started CTA. | `Phase 2` |
| **5** | Sign In / Start (`1 of 3`) | Mobile `+880` input, OTP notice, `Continue with Google`. | `MVP (Adapted)` at `/login` (Email/Password); Phone OTP & Google OAuth `Phase 2` |
| **6** | Verify Your Number (`2 of 3`) | 6-digit OTP entry, resend timer, numeric keypad. | `Phase 2` (SMS OTP deferred) |
| **7** | Make It Yours (`3 of 3`) | Full name, optional email, `English` / `Bangla` language selector, Finish setup. | `MVP (Done)` via `/signup` & `/account` |
| **8** | Customer Home | Greeting + name, `Alerts` button, profile avatar, search bar, blue `ACTIVE TOKEN` card (`Track queue & arrival estimate`), service categories, `Nearby organizations` with availability/wait, `Popular services` chips, bottom nav. | `MVP (Done)` at `/` (Diagnostic Centres MVP) |
| **9** | Explore — Find an Organization | Search organizations, category filter pills, `Organizations near you` list (name, area, distance, `Available`, `Est. X min`), bottom nav (`Explore` active). | `MVP (Done)` at `/explore` |
| **10** | Organization Details | Category badge, org name, address, today's hours, `In queue` + est. wait + congestion status, `Available services` list, `Book Token` CTA. | `MVP (Next Planned Task)` |
| **11** | Choose a Service (`1 of 2`) | Org summary, selectable service cards (walk-in tokens left + est. wait, or fixed next slot), `Continue` CTA. | `MVP` (walk-in services; fixed slots marked future) |
| **12** | Book Your Token (`2 of 2`) | Selected org/service, date selector, preferred arrival chips (`not a fixed slot`), visitor selector (`Change`), `Confirm Booking` CTA. | `MVP (Today Walk-In Only)` via `book_walkin_token`; future dates/slots `Phase 2` |
| **13** | Booking Confirmed | Confirmation check, blue token card (`A025`), org/service/time, people ahead + est. wait, `Demo QR`, offline notice, `Track live queue`, `Cancel Token`. | `MVP` |
| **14** | Live Queue Tracking | `LIVE` badge, `NOW SERVING` (`A019`), `YOUR TOKEN` (`A025`), est. wait, progress bar, smart notification status (`2 people ahead`), arrival estimate + pace, `View digital ticket`. | `MVP` (Realtime `queue_sessions`) |
| **15** | Notifications | `Mark all as read`, today's alerts (`Queue reminder`, `Token booking confirmation`, `Queue position updated`, `Service announcements`), unread dots, reminder settings link. | `MVP` (partial in Home `AlertsPanel`) |
| **16** | My Bookings | Filter tabs (`All`, `Upcoming`, `Completed`, `Cancelled`), `ACTIVE` card (`Track live queue`), `Upcoming` list, `Recent history`. | `MVP` (walk-in active/history); scheduled upcoming `Phase 2` |
| **17** | My Profile | Profile card + edit link, `PREFERENCES` (`Language`, `Notifications`, `Personal info`), `Family members`, `Text size, language & low-data mode`, `Help and support`, `Logout`. | `MVP (Partial)` at `/account` (`Family members` & `Help` `Phase 2`) |
| **18** | Who Is This Visit For? | Select `Myself` or saved family member, permission note (`No identity document is stored here`), `Back to booking`. | `Phase 2` UI (`family_members` table ready in schema) |
| **19** | Accessibility & Language | `English` / `বাংলা` buttons, `Open large-text queue view`, `Open saved token · Low-data view`, slow-connection info. | `MVP (Partial)` via `/account` toggles; dedicated views `Phase 2` |
| **20** | Cancel Your Token? | Token summary, irreversible warning, `Keep my token` / `Yes, cancel` buttons. | `MVP` (calls `cancel_walkin_token`) |
| **21** | Token Cancelled | Confirmation banner (`will no longer be called`), `Book another visit` CTA. | `MVP` |
| **22** | Connection Interrupted (Offline) | `No connection · Showing a saved token`, last synced timestamp, cached token + `Demo QR`, `Retry connection`. | `Phase 2` (offline storage/SW) |
| **23** | Updating Your Queue | Syncing progress bar, `Show saved token instead` fallback. | `Phase 2` |
| **24** | Large-Text Queue View (English) | Oversized accessible cards: confirmed token, `Now serving`, people ahead, est. wait, `2 people ahead` reminder, `View digital token`. | `Phase 2` (Home has `largeTextMode` scaling) |
| **25** | Large-Text Queue View (Bangla) | Full Bangla (`বাংলা`) translation of Page 24 (`আপনার সারির অবস্থা`). | `Phase 2` |
| **26** | Organization Workspace Login | Split desktop view with live queue preview card, `Organization ID`, contact/email, password, `Remember me`, `Sign in to workspace`. | `MVP (Done)` at `/admin/login` |
| **27** | Admin Overview Dashboard | Sidebar nav, demo snapshot banner, overload alert, 5 KPI cards, `Token activity` hourly bar chart, `Service performance`, `Live counter overview` table, avg service time & no-shows. | `MVP (Shell)` at `/admin`; live overview `MVP-Admin`, hourly charts `Phase 2` |
| **28** | Admin Queue Management | Counter selector, overload alert, `NOW SERVING` card (`Next token`, `Complete`, `Skip token`, `Hold token`), `Queue snapshot`, `Waiting queue` table, `Up next`, `Recent activity`. | `MVP (Admin)` via `advance_queue_action` RPC |
| **29** | Admin Services & Counters | Active services / counters online / daily capacity KPIs, `Service availability` table, `Counter allocation` status cards (`Online`, `Overloaded`, `Standby`), `Review allocation`. | `MVP (Admin)` / allocation workflow `Phase 2` |
| **30** | Staff Management (Team Members) | On-duty count, staffed counters, role-based policy, `Today's team` table, `Access & accountability` roles, `Suggested coverage` card. | `Phase 2` UI (RBAC tables exist) |
| **31** | Appointments (Admin) | Next specialist slot, upcoming visit, reminders status, `Appointments` table (`Checked in`, `Confirmed`, `No-show`, `Cancelled`). | `Phase 2` |
| **32** | Analytics & Reports — Daily | `Daily | Weekly | Monthly` toggle, daily KPIs, `Issued vs. completed` hourly chart, `Token outcomes`, `Counter-wise performance`, bottleneck banner. | `Phase 2` |
| **33** | Analytics & Reports — Weekly | Weekly range KPIs, daily volume bar chart, weekly counter performance. | `Phase 2` |
| **34** | Analytics & Reports — Monthly | Month-to-date KPIs, weekly volume bar chart, monthly counter performance. | `Phase 2` |
| **35** | Review Counter Allocation | Detail view for assigning eligible standby staff to `Counter 4` with non-transfer queue notice, `Send assignment request` / `Keep current allocation`. | `Phase 2` |
| **36** | Assignment Request Pending | Confirmation state (`Counter 4 is not online yet`, `Request recorded in this prototype`), `Return to workspace`. | `Phase 2` |
| **37** | Explore — Empty Search State | `No organizations found`, search tips (check Bangla/English spelling, remove distance filter), `Clear search` CTA. | `MVP` (companion state for Page 9) |
