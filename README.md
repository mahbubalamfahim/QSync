# QSync — Know the Wait Before You Go

Live walk-in queue visibility and transparent waiting estimates for diagnostic centres in Dhaka, Bangladesh.

## What QSync does

QSync lets customers browse diagnostic centres, book walk-in tokens, track their queue position in real time, receive notifications when their turn is approaching, and cancel tokens if plans change. Diagnostic centre staff manage counters and call tokens through an admin workspace.

## Implemented features (verified)

### Customer features
- **Sign in / sign up** — Email/password authentication via Supabase Auth
- **Profile management** — Update name, language, accessibility, and notification preferences
- **Browse centres** — Explore Dhaka diagnostic centres by service, area, and live wait times
- **Book walk-in tokens** — Issue a live walk-in token for today's queue with idempotency protection
- **Cancel tokens** — Cancel waiting/called/held tokens; idempotent and preserves queue integrity
- **Track token status** — View live status (waiting, called, serving, held, completed, skipped, cancelled)
- **Notifications** — Booking confirmations, 2-ahead reminders, token calls, holds, skips, cancellations; real-time updates via Supabase Realtime; mark-as-read
- **My bookings** — View active tokens and visit history

### Admin features
- **Admin sign in** — Organization ID, email, and password with role-based access
- **Admin dashboard** — Organization KPIs: waiting, in progress, completed, cancelled, online counters
- **Queue management** — Call, serve, complete, skip, hold, and recall tokens per counter
- **Activity log** — Recent queue actions with service/counter/token context

### Infrastructure
- **Supabase** — Auth, PostgreSQL database, Row Level Security (RLS), Realtime subscriptions
- **Next.js 16** — App Router, Server Actions, server and browser Supabase clients
- **AppLink SMS** — SMS gateway integration for Bangladesh (server-side only; requires AppLink credentials)
- **AppLink subscription callbacks** — Webhook endpoint for subscriber notification events with fingerprint-based idempotency

## Technology stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Auth / Database / Realtime | Supabase |
| Validation | Zod |
| Icons | Lucide React |
| Build | Turbopack |

## Local setup

### Prerequisites
- Node.js 18+
- A Supabase project (free tier is sufficient)

### 1. Clone and install

```bash
git clone <repository-url>
cd QSync
npm install
```

### 2. Configure environment variables

Create a `.env.local` file in the project root. Do **not** commit this file.

```
# Supabase (Required)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...

# Application URL (used for auth redirects)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Optional auth providers (disabled by default)
NEXT_PUBLIC_GOOGLE_OAUTH_ENABLED=false
NEXT_PUBLIC_PHONE_OTP_ENABLED=false

# AppLink SMS API (Server-only; optional for demo)
APPLINK_APPLICATION_ID=
APPLINK_PASSWORD=
APPLINK_SMS_SOURCE_ADDRESS=
```

Obtain Supabase URL and publishable key from **Supabase Dashboard → Project Settings → API**.

### 3. Set up the database

Apply the migrations in order via the Supabase Dashboard SQL Editor:

1. `supabase/migrations/20261202000100_init_qsync_schema.sql` — core tables
2. `supabase/migrations/20261202000200_rls_and_realtime.sql` — RLS policies and Realtime
3. `supabase/migrations/20261208000300_app_link_subscription_events.sql` — AppLink event inbox
4. `supabase/migrations/20261208000400_cancellation_notifications.sql` — cancellation notifications

Then run the seed file:
```bash
supabase db reset --file supabase/seed.sql
```
Or paste `supabase/seed.sql` into the Supabase Dashboard SQL Editor.

The seed creates 3 demo diagnostic centres in Dhaka (all marked `is_demo = true`), services, counters, and today's queue sessions. These are simulated records and are **not** connected to real healthcare institutions.

### 4. Provision an admin user

The seed does **not** create admin users. After creating a real test user via Supabase Auth (Email/Password), link them as an org admin:

```sql
insert into public.organization_members (organization_id, user_id, role)
values ('11111111-1111-4111-8111-111111111101', '<YOUR_AUTH_USER_UUID>', 'org_admin');
```

Replace `<YOUR_AUTH_USER_UUID>` with the UUID from your Supabase Auth user record. The seed notes this at the bottom of `supabase/seed.sql`.

### 5. Run the development server

```bash
npm run dev
```

Open http://localhost:3000.

## Environment variables

| Variable | Exposure | Required | Description |
|----------|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser-exposed | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-exposed | Yes | Supabase publishable (anon) key |
| `NEXT_PUBLIC_APP_URL` | Browser-exposed | No | App URL for auth redirects (defaults to `http://localhost:3000`) |
| `NEXT_PUBLIC_GOOGLE_OAUTH_ENABLED` | Browser-exposed | No | Google OAuth (default `false`) |
| `NEXT_PUBLIC_PHONE_OTP_ENABLED` | Browser-exposed | No | Phone OTP auth (default `false`) |
| `APPLINK_APPLICATION_ID` | Server-only | No | AppLink SMS application ID |
| `APPLINK_PASSWORD` | Server-only | No | AppLink SMS password |
| `APPLINK_SMS_SOURCE_ADDRESS` | Server-only | No | AppLink SMS sender address |
| `APPLINK_SMS_PROXY_URL` | Server-only | No | HTTPS proxy URL for static outbound IP (Vercel production) |
| `RELAY_URL` | Server-only | No | SMS Relay endpoint URL (alternative to direct AppLink calls) |
| `RELAY_SHARED_SECRET` | **Secret — server-only** | No | Shared secret for SMS Relay authentication |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret — server-only** | Yes | Service-role key for AppLink subscription callback. Bypasses RLS. Never expose in browser. |

Never expose `APPLINK_PASSWORD` or `SUPABASE_SERVICE_ROLE_KEY` in the browser.

## Supabase configuration notes

### Email confirmation
Customer sign-up sends a confirmation email. Users cannot sign in until they confirm their email. For demo convenience, you can disable email confirmations in **Supabase Dashboard → Authentication → Settings → "Enable email confirmations"** (set to off).

### Realtime
Customer notifications and live queue updates use Supabase Realtime. Ensure Realtime is enabled for the `notifications`, `tokens`, `queue_sessions`, and `counters` tables in **Supabase Dashboard → Database → Replication**.

### Row Level Security
RLS is enabled on all public tables. Customers can only read/update their own notifications and tokens. Admin workspace access is enforced via `organization_members` roles (`org_admin` or `counter_staff`).

## AppLink SMS (optional, not required for demo)

SMS sending via AppLink requires:
- `APPLINK_APPLICATION_ID` and `APPLINK_PASSWORD` set on the server
- A static IPv4 address allowlisted by AppLink (ticket #2026120439000037 pending)

Vercel free/hobby tier uses dynamic outbound IPs, so SMS calls from Vercel need
either:
- **Static-IP proxy**: Set `APPLINK_SMS_PROXY_URL` to an HTTPS proxy with a
  static IPv4 address, then pass a proxy-aware fetch to `sendApplinkSms()`.
  AppLink confirmed third-party fixed static IPs are acceptable for allowlisting.
- **SMS Relay**: Deploy `infra/applink-sms-relay` on a host with a static IPv4
  address, set `RELAY_URL` and `RELAY_SHARED_SECRET` on Vercel, and route SMS
  through the relay instead of calling AppLink directly.

Without SMS credentials, `sendApplinkSms()` returns a graceful "not configured"
error. The app functions fully without SMS.

## Vercel deployment

QSync is configured for deployment on Vercel. Connect your GitHub repository to Vercel and add the environment variables above.

**SMS static IP limitation:** Vercel free/hobby tier uses dynamic outbound IPv4 addresses. AppLink requires static IP allowlisting for its SMS API. To send SMS from production, choose one:

1. **Static-IP proxy service**: Set `APPLINK_SMS_PROXY_URL` on Vercel to an HTTPS proxy with a static IPv4 address. AppLink confirmed third-party fixed static IPs are acceptable for allowlisting. Pass a proxy-aware fetch to `sendApplinkSms()` in your server code.
2. **SMS Relay**: Deploy `infra/applink-sms-relay` on a host with a static IPv4 address (VPS, Railway, Render, etc.), set `RELAY_URL` and `RELAY_SHARED_SECRET` on Vercel, and route SMS through the relay.
3. **Vercel Pro plan** ($100/month): Provides native static outbound IPv4 addresses.

Without SMS credentials configured, SMS gracefully returns "not configured" errors. All other features work without SMS.

**Inbound webhook callbacks** (`/api/applink/subscription/notify`) work on Vercel's stable domain without a static IP.

## Features not yet implemented (Phase 2 / pending)

The following are explicitly **not** part of the current release:

- Future date booking (walk-in tokens are today-only)
- Family profile management
- Fixed appointment booking (only walk-in queue mode is active)
- Google OAuth and Phone OTP (disabled by default)
- QR code rendering
- SMS delivery receipt verification

## Submission notes

- All user-facing flows are gated behind Supabase Auth where appropriate.
- RLS policies prevent cross-user data access.
- Idempotency keys protect against duplicate token bookings.
- Cancellation notifications are emitted idempotently (`WHERE NOT EXISTS` guard).
- Demo data is clearly marked with "Simulated DEMO DATA" badges throughout the UI.
