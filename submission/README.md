# QSync — Submission Package

**AppQuest 2.0 Submission**  
**Project:** QSync — Premium Queue Management for Diagnostic Centres  
**Production URL:** https://q-sync-puce.vercel.app  
**Status:** Code complete, production previously reachable  
**Demo video:** To be added manually (not included in this package)

---

## Folder Structure

```
submission/
├── QSync_Pitch_Deck.pptx          # 10-slide pitch deck
├── QSync_Demo_Script.md           # 5-7 minute demonstration script
├── SCREENSHOT_CHECKLIST.md        # Screenshot capture checklist
├── TECHNICAL_ARCHITECTURE.md      # Technical architecture overview
├── FINAL_REPORT.md                # Final submission report
├── README.md                      # This file
├── evidence/                      # All captured QA screenshots (24 files)
│   ├── Admin-01.png, Admin-02.png, Admin-1.png through Admin-4.png, Admin-login.png
│   ├── Admin-login.png
│   ├── AppLink_Webhook_Code.png
│   ├── Bookings.png
│   ├── Homepage.png
│   ├── Homepage_D.Centers.png
│   ├── My_Account.png
│   ├── Notification-01.png, Notification-02.png
│   ├── QSync_loading.png
│   ├── Supabase_Database_Schema.png
│   ├── Technology_Stack.png, Technology_Stack_01.png
│   ├── Token--1.png, Token-confirm-1.png, Token-Confirm.png, Token.png
│   └── T-cancel-1.png, T-cancel-2.png
└── create_pitch_deck.py           # Python script used to generate pitch deck
```

---

## How to Use This Submission Package

### 1. Pitch Deck (`QSync_Pitch_Deck.pptx`)
10-slide presentation covering:
1. Title slide
2. The Problem
3. Proposed Solution: QSync
4. Target Users & Use Case
5. Customer Features
6. Organization & Admin Features
7. Live Queue & Booking Workflow
8. Technical Architecture
9. Security, Reliability & AppLink Integration
10. Conclusion

### 2. Demo Script (`QSync_Demo_Script.md`)
Complete 5-7 minute demonstration script with timing breakdown, covering:
- Customer signup, booking, and live queue tracking
- Admin login and queue management
- AppLink integration explanation
- Closing remarks

### 3. Screenshot Checklist (`SCREENSHOT_CHECKLIST.md`)
Complete checklist of 14 required screenshots across:
- Customer flow (7 screenshots)
- Admin flow (3 screenshots)
- Technical evidence (4 screenshots)

All 14 evidence screenshots are already captured in `submission/evidence/`.

### 4. Technical Architecture (`TECHNICAL_ARCHITECTURE.md`)
Complete technical overview covering:
- System architecture diagram (text-based)
- Technology stack
- Data model
- Token state machine
- Queue math algorithm
- Security architecture (RLS)
- AppLink integration details
- File structure

### 5. Final Report (`FINAL_REPORT.md`)
Complete project status report covering:
- Production functionality verification
- Code quality checks (lint, typecheck, tests, build)
- Remaining tasks ordered by urgency
- Demo sequence
- What NOT to claim

### 6. Evidence Screenshots (`submission/evidence/`)
All 24 QA screenshots captured during testing:
- **Admin flow:** 7 screenshots (Admin-01, Admin-02, Admin-1 through Admin-4, Admin-login)
- **Home page:** 1 screenshot (Homepage)
- **Explore centers:** 1 screenshot (Homepage_D.Centers)
- **Booking flow:** 4 screenshots (Token.png, Token-confirm-1.png, Token-Confirm.png, Token--1.png)
- **Cancellation flow:** 2 screenshots (T-cancel-1.png, T-cancel-2.png)
- **Bookings:** 1 screenshot (Bookings.png)
- **Account:** 1 screenshot (My_Account.png)
- **Notifications:** 2 screenshots (Notification-01.png, Notification-02.png)
- **Loading screen:** 1 screenshot (QSync_loading.png)
- **Database schema:** 1 screenshot (Supabase_Database_Schema.png)
- **Technology stack:** 2 screenshots (Technology_Stack.png, Technology_Stack_01.png)
- **AppLink webhook code:** 1 screenshot (AppLink_Webhook_Code.png)

**Total: 24 evidence screenshots**

---

## Demo Video

**NOT INCLUDED.** The demo video must be recorded manually before submission. Use `QSync_Demo_Script.md` as the script. Record from `http://localhost:3000` (local development) unless production is confirmed accessible at `https://q-sync-puce.vercel.app`.

**Duration:** 5-7 minutes  
**Content:** Customer signup → booking → live queue tracking → admin login → queue management → cancellation  
**Do NOT send real SMS or trigger paid services during recording**

---

## Known Limitations (Disclose in Submission)

| Limitation | Detail |
|------------|--------|
| AppLink integration not live-tested | Webhook code implemented; AppLink credentials and webhook registration not confirmed in local repository (production Vercel env vars not checked) |
| No production deployment confirmed | Production URL `https://q-sync-puce.vercel.app` was previously reachable; verify current status |
| No real Supabase data | All data shown is simulated demo data |
| Email confirmation may block signup | Can be disabled in Supabase Dashboard for demo |
| SMS not configured | AppLink SMS credentials not set; SMS gracefully returns "not configured" |
| No custom domain | Uses Vercel subdomain `q-sync-puce.vercel.app` |

---

## What NOT to Claim

| Claim | Status |
|-------|--------|
| "AppLink integration is live" | False — code implemented but not live-tested |
| "Production deployment confirmed" | False — production URL previously reachable; verify current status |
| "Real patients use QSync" | False — all data is simulated |
| "SMS notifications work" | False — no SMS credentials configured |
| "AppQuest eligibility confirmed" | False — determined by AppLink, not code |
| "AppLink approved our integration" | False — no approval received |

## Team & Track

| Field | Value |
|-------|-------|
| Competition track | Community & Industry |
| Team size | 3 |
| Team members | Not confirmed in repository — verify names and roles before submission |

---

## Contact

For questions about this submission, refer to the QSync project repository at `C:\Users\HP\OneDrive\Desktop\QSync`.