# QSync — Screenshot Capture Checklist

This checklist defines the screenshots needed for the AppQuest 2.0 submission.
Production URL: https://q-sync-puce.vercel.app (previously verified reachable).
All screenshots may be captured from localhost (http://localhost:3000) or production,
whichever is accessible at capture time.

**Important:** All data shown must be simulated demo data. Do not capture real patient names,
phone numbers, or medical information. Do not capture credentials, secrets, or API keys.

---

## 1. Customer Flow Screenshots

### 1.1 Home Page — `/`
**Purpose:** Show the landing page and available diagnostic centres.

**What to capture:**
- Full page view of the home page with the QSync header
- List of diagnostic centres with service types, wait times, and online counter counts
- "Preparing Your Experience" loading state (if visible)

**Why it matters:** Demonstrates the core value proposition — patients can browse centres and see live queue status before booking.

**Login required:** No

---

### 1.2 Explore Diagnostic Centres — `/explore`
**Purpose:** Show service discovery and filtering.

**What to capture:**
- Full page with list of diagnostic centres
- Service cards showing service type (blood test, X-ray, ultrasound, ECG, etc.)
- Live wait times and queue status for each centre
- Centre cards marked as demo data

**Why it matters:** Shows patients can discover and filter diagnostic centres by service and availability.

**Login required:** No

---

### 1.3 Booking a Token — `/organizations/[slug]/book`
**Purpose:** Show the walk-in token booking flow.

**What to capture:**
- Service details page with service name, description, average service time, daily capacity
- Family member selection (if applicable)
- "Book Now" button action
- Booking confirmation page showing token number, service name, room, and estimated wait time

**Why it matters:** Demonstrates the core booking functionality — the primary user action in QSync.

**Login required:** Yes (requires authenticated user)

---

### 1.4 Live Token Tracking — `/tokens/[id]`
**Purpose:** Show real-time queue position tracking.

**What to capture:**
- Token page showing ticket number (e.g., A-014)
- Current status (waiting, called, serving, held, completed)
- Estimated wait time and position in queue
- Room/counter assignment
- "Now serving" indicator if applicable

**Why it matters:** Demonstrates the premium queue flow visualization — the key differentiator of QSync.

**Login required:** Yes (token must belong to the authenticated user)

---

### 1.5 My Bookings — `/bookings`
**Purpose:** Show booking history and active tokens.

**What to capture:**
- List of past and active tokens
- Token status for each booking (waiting, called, serving, completed, cancelled)
- Booking dates and service details

**Why it matters:** Shows patients can track their booking history and active tokens.

**Login required:** Yes

---

### 1.6 Notifications — `/notifications`
**Purpose:** Show queue-related notifications.

**What to capture:**
- List of notifications (booking confirmed, 2-ahead reminder, token called, token held, token skipped, cancellation)
- Read/unread status indicators
- Notification timestamps

**Why it matters:** Demonstrates the notification system that keeps patients informed throughout their queue journey.

**Login required:** Yes

---

### 1.7 Account Settings — `/account`
**Purpose:** Show profile management.

**What to capture:**
- Profile editing form (name, language, accessibility, notification preferences)
- Large text mode and low data mode toggles

**Why it matters:** Shows user control over preferences and accessibility.

**Login required:** Yes

---

## 2. Admin Flow Screenshots

### 2.1 Admin Login — `/admin/login`
**Purpose:** Show admin authentication.

**What to capture:**
- Login form with organization ID, email, and password fields
- Validation error states (if applicable)

**Why it matters:** Shows role-based access control for staff.

**Login required:** No (this is the login page itself)

---

### 2.2 Admin Dashboard — `/admin`
**Purpose:** Show organization-level KPIs and overview.

**What to capture:**
- Dashboard header with organization name and role
- KPI cards: waiting, in progress, completed, cancelled, online counters
- List of services with their queue status
- List of counters with current status

**Why it matters:** Demonstrates administrative oversight of diagnostic centre operations.

**Login required:** Yes (requires org_admin or counter_staff role)

---

### 2.3 Queue Management — `/admin/queue`
**Purpose:** Show counter-level queue operations.

**What to capture:**
- Counter selector dropdown
- "Now Serving" card showing current token
- Queue snapshot with waiting, on hold, online counters, and estimated wait
- Up next token list
- Waiting queue table with token numbers, visitor names, booked times, and skip action
- On hold tokens with recall action
- Recent activity feed with actions, timestamps, and counter/service context

**Why it matters:** Demonstrates the core staff workflow — managing the queue in real time.

**Login required:** Yes (requires counter assignment and org_admin or counter_staff role)

---

## 3. Technical Evidence Screenshots

### 3.1 Loading Screen — `src/components/shared/QSyncLoading.tsx`
**Purpose:** Show the premium loading screen design.

**What to capture:**
- QSync logo and tagline ("Know the Wait Before You Go")
- Circular queue visualization with ticket cards (A-014, A-015, A-016, A-017)
- "Now Serving" active ticket card
- Bottom feature strip with three items
- Loading text ("Preparing Your Experience...")

**Why it matters:** Demonstrates the premium visual design that distinguishes QSync from basic loading screens.

**Login required:** No (appears during page transitions)

---

### 3.2 AppLink Subscription Webhook — Route File
**Purpose:** Show the AppLink integration code.

**What to capture:**
- Code snippet of `src/app/api/applink/subscription/notify/route.ts`
- Code snippet of `src/lib/applink/notification.mjs`
- Code snippet of `src/lib/applink/subscription.mjs`
- Migration file `supabase/migrations/20261208000300_app_link_subscription_events.sql`

**Why it matters:** Demonstrates the AppLink integration implementation — a key AppQuest 2.0 requirement.

**Login required:** No (code screenshots)

**Note:** Clearly state in the submission that this webhook is implemented but NOT live-tested with AppLink. No credentials are configured.

---

### 3.3 Database Schema
**Purpose:** Show the database design.

**What to capture:**
- `supabase/migrations/20261202000100_init_qsync_schema.sql` — core tables
- `supabase/migrations/20261202000200_rls_and_realtime.sql` — RLS and Realtime
- `supabase/migrations/20261208000300_app_link_subscription_events.sql` — AppLink event inbox
- `supabase/migrations/20261208000400_cancellation_notifications.sql` — cancellation notifications

**Why it matters:** Demonstrates the database design, RLS policies, and migration history.

**Login required:** No (code screenshots)

---

### 3.4 Technology Stack
**Purpose:** Show the technology stack from package.json.

**What to capture:**
- `package.json` showing Next.js 16, React 19, Tailwind CSS, Supabase, Zod, Lucide React

**Why it matters:** Documents the technology stack for judges.

**Login required:** No

---

## 4. Screenshot Capture Guidelines

| Guideline | Detail |
|-----------|--------|
| **Environment** | Capture from `http://localhost:3000` or `https://q-sync-puce.vercel.app`, whichever is accessible |
| **Data** | All data must be simulated demo data — no real patient information |
| **Credentials** | Never capture or display passwords, API keys, or service-role keys |
| **URLs** | Record the exact URL for each screenshot in your submission notes |
| **Resolution** | Use consistent browser window size (recommend 1280x720 or 1920x1080) |
| **Browser** | Use Chrome or Firefox in standard zoom (100%) |
| **Annotations** | Add callout arrows or text boxes to highlight key features (optional but recommended) |

---

## 5. Production URL Reference

Production URL: `https://q-sync-puce.vercel.app` (previously verified reachable).
If production is accessible, screenshots may be captured from production URLs below:

| Page | URL | Login Required |
|------|-----|----------------|
| Home | `https://q-sync-puce.vercel.app/` | No |
| Explore | `https://q-sync-puce.vercel.app/explore` | No |
| Login | `https://q-sync-puce.vercel.app/login` | No |
| Signup | `https://q-sync-puce.vercel.app/signup` | No |
| Book Token | `https://q-sync-puce.vercel.app/organizations/[slug]/book` | Yes |
| Live Token | `https://q-sync-puce.vercel.app/tokens/[id]` | Yes (token owner) |
| Cancel Token | `https://q-sync-puce.vercel.app/tokens/[id]/cancel` | Yes (token owner) |
| Booking Confirmed | `https://q-sync-puce.vercel.app/tokens/[id]/confirmed` | Yes (token owner) |
| My Bookings | `https://q-sync-puce.vercel.app/bookings` | Yes |
| Notifications | `https://q-sync-puce.vercel.app/notifications` | Yes |
| Account | `https://q-sync-puce.vercel.app/account` | Yes |
| Admin Login | `https://q-sync-puce.vercel.app/admin/login` | No |
| Admin Dashboard | `https://q-sync-puce.vercel.app/admin` | Yes (org_admin or counter_staff) |
| Admin Queue | `https://q-sync-puce.vercel.app/admin/queue` | Yes (counter assignment) |

**Note:** Verify production is accessible before capturing production screenshots. If production is not reachable, capture all screenshots from `http://localhost:3000` instead.

---

## 6. What NOT to Capture

- ✗ Passwords, API keys, service-role keys, or any secrets
- ✗ Real patient names, phone numbers, or medical information
- ✗ Other users' tokens or booking data
- ✗ Production environment variables
- ✗ Unverified AppLink credentials or live API responses
- ✗ Any data that is not clearly marked as demo/simulated

---

## 7. Screenshot Delivery

Save all screenshots in:
```
submission/evidence/
```

Suggested naming convention:
```
01-home-page.png
02-explore-centres.png
03-book-token.png
04-live-token-tracking.png
05-my-bookings.png
06-notifications.png
07-account-settings.png
08-admin-login.png
09-admin-dashboard.png
10-admin-queue-management.png
11-loading-screen.png
12-applink-webhook-code.png
13-database-schema.png
14-technology-stack.png
```

---

**Total screenshots to capture: 14**
- Customer flow: 7
- Admin flow: 3
- Technical evidence: 4

**IMPORTANT:** Production URL `https://q-sync-puce.vercel.app` was previously verified reachable. Verify current accessibility before capturing production screenshots. If production is not reachable, capture all screenshots from `http://localhost:3000` instead.