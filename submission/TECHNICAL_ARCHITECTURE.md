# QSync — Technical Architecture Overview

**Project:** QSync — Premium Queue Management for Diagnostic Centres  
**Submission:** AppQuest 2.0  
**Status:** Code-complete, not deployed to production  
**Demo URL:** http://localhost:3000 (local development only)

---

## Architecture Summary

QSync is a full-stack web application built with Next.js 16 (App Router), React 19, Tailwind CSS, and Supabase. It follows a serverless, server-component-first architecture with client-side interactivity only where needed.

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                         │
│  Next.js 16 App Router  │  React 19  │  Tailwind CSS           │
│  Server Components      │  Client Components (where needed)     │
└─────────────────────────────────────────────────────────────────┘
                              │ HTTPS
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     SUPABASE PLATFORM                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐    │
│  │   Auth       │  │   Postgres   │  │    Realtime      │    │
│  │ (Auth JWT)   │  │   (Tables)   │  │ (Queue, tokens,  │    │
│  │              │  │   RLS        │  │  notifications)  │    │
│  └──────────────┘  └──────────────┘  └──────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              │
                    AppLink Webhook (optional, not live-tested)
                              │
                    https://q-sync-puce.vercel.app/api/applink/subscription/notify
```

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend Framework | Next.js 16 (App Router) | Server-side rendering, routing, server actions |
| UI Library | React 19 | Component-based UI |
| Styling | Tailwind CSS | Utility-first CSS |
| Icons | Lucide React | Icon set |
| Authentication | Supabase Auth | Email/password auth, email confirmation |
| Database | Supabase Postgres | Relational data store |
| Realtime | Supabase Realtime | Live queue and notification updates |
| Validation | Zod | Schema validation for all inputs |
| Type Safety | TypeScript | Static type checking |
| Build | Turbopack | Fast builds and dev server |

---

## Data Model

The database schema includes the following core tables:

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `organizations` | Diagnostic centres | id, org_code, name, slug, address, is_active, is_demo |
| `services` | Services offered by centres | id, organization_id, service_type, name, avg_service_minutes, daily_capacity, queue_mode |
| `counters` | Service counters | id, organization_id, service_id, name, status |
| `counter_staff_assignments` | Staff-to-counter mapping | id, organization_id, counter_id, user_id, is_active |
| `queue_sessions` | Daily queue sessions per service | id, organization_id, service_id, service_date, is_open, waiting_count |
| `tokens` | Walk-in queue tokens | id, organization_id, service_id, session_id, token_number, status, passenger_name, booked_at |
| `notifications` | User notifications | id, user_id, token_id, type, title, body, is_read, created_at |
| `profiles` | User profiles | id, full_name, phone, email, preferred_language, notifications_enabled |
| `family_members` | Family members for booking | id, profile_id, full_name, relationship, is_demo |
| `queue_activity_logs` | Audit log of queue actions | id, organization_id, counter_id, token_id, action, metadata, created_at |
| `app_link_subscription_events` | AppLink webhook events | id, subscriber_id, status, payload, fingerprint, created_at |

---

## Token Status Machine

Tokens follow a strict state machine enforced by a database trigger:

```
waiting → called → serving → completed
       ↓         ↓         ↓      ↓
     held    held       held   (terminal)
     ↓      skipped   skipped
     ↓
   cancelled (terminal)
```

Valid transitions:
- waiting → called, serving, held, skipped, cancelled
- called → serving, held, completed, skipped, cancelled
- serving → completed, held, skipped
- held → called, serving, skipped, cancelled
- completed, skipped, cancelled → terminal (no transitions)

---

## Queue Math (Deterministic, Not AI)

Estimated wait time is calculated deterministically:

```
wait_minutes = ceil(people_ahead × avg_service_minutes / active_counters)
```

Never uses AI or ML for predictions. All values come from actual queue data.

---

## Security Architecture

### Row Level Security (RLS)
- RLS is enabled on **all** public tables
- No RLS policies grant access to `anon` or `authenticated` roles directly
- Client-side access is fully denied by default
- Service-role client (server-only) performs writes that bypass RLS
- Counter staff can only operate counters they are assigned to (via `counter_staff_assignments`)

### Authentication
- Supabase Auth with email/password
- Email confirmation required (can be disabled in local development)
- Session management via cookies (httpOnly)
- Server-side session verification using `@supabase/ssr`

### Authorization
- Customer routes: Users can only access their own tokens and notifications
- Admin routes: Users must have `org_admin` or `counter_staff` role in `organization_members`
- Counter operations: Users can only operate counters they are assigned to via `counter_staff_assignments`

### Idempotency
- Token booking uses idempotency keys to prevent duplicate bookings
- Cancellation notifications use `WHERE NOT EXISTS` guard to prevent duplicate notifications
- AppLink webhook events use `ignoreDuplicates: true` with fingerprint-based deduplication

---

## AppLink Integration

**IMPORTANT: This integration is implemented in code but NOT live-tested with AppLink.**

| Component | Implementation | Status |
|-----------|---------------|--------|
| Webhook route | `POST /api/applink/subscription/notify` | ✅ Code complete |
| Credential validation | `APPLINK_APPLICATION_ID` + `APPLINK_PASSWORD` | ✅ Code complete |
| Payload validation | Zod schema | ✅ Code complete |
| Fingerprint computation | SHA-256 of subscriberId + status + timeStamp | ✅ Code complete |
| Database persistence | `app_link_subscription_events` table | ✅ Migration created |
| Idempotency | `ignoreDuplicates: true` on fingerprint conflict | ✅ Code complete |
| Live AppLink connection | NOT configured | ❌ Not configured |

**To activate:** Obtain `APPLINK_APPLICATION_ID` and `APPLINK_PASSWORD` from AppLink, configure them in Vercel Production environment variables, register the webhook URL with AppLink Support, and apply the migration to production.

---

## Project Structure

```
src/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Authentication routes
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── auth/
│   │   ├── actions.ts            # Server actions for auth
│   │   └── callback/route.ts     # OAuth/callback handler
│   ├── api/
│   │   └── applink/
│   │       └── subscription/
│   │           └── notify/
│   │               └── route.ts  # AppLink webhook
│   ├── bookings/page.tsx         # My bookings
│   ├── explore/page.tsx          # Diagnostic centre discovery
│   ├── notifications/page.tsx    # User notifications
│   ├── organizations/[slug]/     # Organization detail + booking
│   ├── page.tsx                  # Home page
│   └── tokens/[id]/              # Live token tracking + cancel + confirmed
├── components/                   # React components
│   ├── admin/                    # Admin components
│   ├── auth/                     # Auth components (logo, forms)
│   ├── bookings/                 # Booking components
│   ├── explore/                  # Centre discovery components
│   ├── home/                     # Home page components
│   ├── notifications/            # Notification components
│   ├── organizations/            # Organization components
│   ├── shared/                   # Shared components (QSyncLoading, etc.)
│   └── tokens/                   # Token components
├── lib/
│   ├── auth/                     # Auth session management
│   ├── applink/                  # AppLink integration
│   │   ├── notification.mjs      # Notification processing
│   │   ├── subscription.mjs      # Callback verification
│   │   ├── subscription.ts       # Type exports
│   │   └── sms.ts                # SMS sending (direct + relay)
│   ├── admin/                    # Admin data fetching
│   ├── env.ts                    # Environment variable validation
│   ├── home/                     # Home page data fetching
│   ├── organizations/            # Organization data
│   ├── queue-math.ts             # Deterministic wait-time calculation
│   ├── supabase/                 # Supabase clients (server/browser)
│   └── validators/               # Zod validation schemas
├── types/
│   └── database.ts               # TypeScript type definitions
└── middleware.ts                 # Next.js middleware (if present)

supabase/
├── config.toml                   # Supabase project configuration
├── migrations/                   # Database migrations (6 files)
└── seed.sql                      # Seed data for demo
```

---

## Infrastructure & Deployment

### Local Development
- Node.js 18+
- `npm install` to install dependencies
- `.env.local` with Supabase URL and publishable key
- `npm run dev` to start development server on http://localhost:3000
- Apply migrations via Supabase Dashboard SQL Editor or `supabase db reset`

### Production Deployment (Vercel)
- Connect GitHub repository to Vercel
- Add environment variables in Vercel Project Settings
- Apply migrations to production Supabase project
- Seed production database
- Register webhook URL with AppLink Support (for subscription notifications)

### Environment Variables Required

| Variable | Exposure | Required | Purpose |
|----------|----------|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Yes | Supabase publishable key |
| `NEXT_PUBLIC_APP_URL` | Public | No | Auth redirect URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Yes (webhook) | Service-role key for AppLink webhook |
| `APPLINK_APPLICATION_ID` | Server-only | No (webhook) | AppLink application ID |
| `APPLINK_PASSWORD` | Server-only | No (webhook) | AppLink password |
| `APPLINK_SMS_SOURCE_ADDRESS` | Server-only | No | SMS sender address |
| `RELAY_URL` | Server-only | No | SMS relay endpoint |
| `RELAY_SHARED_SECRET` | Server-only | No | SMS relay shared secret |

---

## Known Limitations

1. **AppLink integration not live-tested** — Webhook code is implemented but no credentials configured, no webhook registered with AppLink Support
2. **No live production deployment** — Application not deployed to Vercel production
3. **No email confirmations in local dev** — Can be disabled in Supabase Dashboard for demo convenience
4. **Demo data is simulated** — Seed data creates demo diagnostic centres, not real healthcare institutions
5. **No production data** — No real users, bookings, or queue data in production
