QSync — Product Demonstration Script
====================================
Target duration: 5-7 minutes
Presenter notes: All features demonstrated on localhost (http://localhost:3000).
Do NOT connect to production. Do not send real SMS. Do not use real patient data.
All patient and centre data is simulated demo data.

====================================
SECTION 1: INTRODUCTION (30 seconds)
====================================
"Good morning. I'm here to present QSync — Know the Wait Before You Go.
QSync is a premium queue management system for diagnostic centres in Dhaka,
Bangladesh. It lets patients book walk-in tokens, track their position in
real time, and receive notifications when their turn approaches. Diagnostic
centre staff can manage counters, call tokens, and view live queue analytics.
Built with Next.js 16, Tailwind CSS, and Supabase."

------------------------------------
SECTION 2: PROBLEM & SOLUTION (45 seconds)
------------------------------------
"Patients at diagnostic centres often arrive without knowing how long they'll
wait. There's no visibility into queue position, no way to estimate wait time,
and manual token management creates crowding at reception.

QSync solves this by giving patients a ticket number — like A-014 — and letting
them track their position live: waiting, called, serving, or completed. Staff
get a dedicated admin dashboard to call next, serve, hold, skip, or recall
tokens per counter."

------------------------------------
SECTION 3: DEMO — CUSTOMER FLOW (2 minutes)
------------------------------------
"Let me walk through the customer experience.

1. Home page: I see a list of diagnostic centres in Dhaka, each showing live
   wait times, online counter counts, and whether a walk-in session is active.
   All centres are marked as demo data.

2. Explore page: I can filter centres by service type — blood test, X-ray,
   ultrasound, ECG, pathology — and see which ones have open queues right now.

3. Booking: I select a service, choose a family member if needed, and book a
   walk-in token. The system assigns a ticket number — say, A-014 — and shows
   me my position in the queue.

4. Live tracking: I navigate to my token page. I see my ticket number, status
   (waiting), estimated wait time, and which room I'll be served in. The page
   updates in real time using Supabase Realtime — no refresh needed.

5. Notifications: I receive a booking confirmation, a 2-ahead reminder, and a
   notification when my token is called.

6. Cancellation: If my plans change, I can cancel my token — whether it's
   waiting, called, or held. The cancellation is idempotent, so cancelling
   twice won't break anything."

------------------------------------
SECTION 4: DEMO — ADMIN FLOW (2 minutes)
------------------------------------
"Now let me switch to the admin perspective.

1. Admin login: I sign in with my organization ID, email, and password. My role
   (org_admin or counter_staff) determines what I can do.

2. Admin dashboard: I see KPIs for my organization — how many patients are
   waiting, how many are in progress, how many completed today, how many
   counters are online.

3. Queue management: I select a counter. I see all waiting tokens for that
   service. I can call the next token, start serving, mark complete, hold, skip,
   or recall tokens. Each action is enforced by server-side role-based access
   control — I can only operate counters I'm assigned to.

4. Activity log: I see a history of recent queue actions — who called what
   token, when, and at which counter."

------------------------------------
SECTION 5: APPLINK INTEGRATION (45 seconds)
------------------------------------
"QSync also integrates with AppLink for subscription notifications. We have
implemented a webhook endpoint at /api/applink/subscription/notify that
receives subscription status updates from AppLink, validates credentials,
computes a fingerprint for idempotency, and persists the event to our
database.

Important: This webhook code is implemented and unit-tested, but it has NOT
been connected to a live AppLink account. No AppLink credentials are configured,
and the webhook URL has not been registered with AppLink Support. This is a
known limitation we will address before production deployment."

------------------------------------
SECTION 6: TECHNICAL ARCHITECTURE (30 seconds)
------------------------------------
"The stack is Next.js 16 with App Router, Tailwind CSS for styling, and Supabase
for authentication, PostgreSQL database, and Realtime subscriptions. All data
access is protected by Row Level Security. Queue math is deterministic — we
never use AI to estimate wait times. Everything is computed from actual queue
length, average service time, and active counter count."

------------------------------------
SECTION 7: CLOSING (30 seconds)
------------------------------------
"QSync turns the waiting room experience from uncertain to transparent. Patients
know their wait time before they arrive. Staff manage queues with confidence.
We're ready for demo and eager to deploy to production pending AppLink
credentials and Supabase configuration. Thank you."

====================================
TIMING SUMMARY
====================================
Introduction:        30 seconds
Problem & Solution:  45 seconds
Customer Flow Demo:  2 minutes
Admin Flow Demo:     2 minutes
AppLink Integration: 45 seconds
Architecture:        30 seconds
Closing:             30 seconds
------------------------------------
TOTAL:               6 minutes 45 seconds

====================================
DEMO SCRIPT NOTES
====================================
- All data shown is simulated demo data, clearly marked as such.
- Do not use real patient names, phone numbers, or medical data.
- Do not send real SMS messages.
- Do not connect to production Supabase or Vercel during the demo.
- If Supabase is not configured locally, show the UI in its unauthenticated
  state and explain the flows conceptually.
- The AppLink webhook is implemented but not live — explain this clearly
  during the demo.
====================================