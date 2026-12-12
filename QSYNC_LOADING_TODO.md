# QSync Global Loading Implementation Checklist

## A. Recovery & Inspection
- [x] Inspect Git status and preserve all existing changes (including cancellation migrations/tests, AppLink, `.gitignore`, `package.json`).
- [x] Inspect previous loading-related diffs (`layout.tsx`, `QSyncLoading.tsx`, skeletons, `page.tsx`, `loading.tsx`).
- [x] Identify all 17 Next.js App Router `page.tsx` routes and 17 `loading.tsx` files.
- [x] Identify mistakes introduced by previous sessions:
  - `src/app/layout.tsx` converted to `'use client'` and dropped `import './globals.css'` + `metadata`.
  - `QSyncLoading.tsx` used `w-screen` (horizontal overflow) and exploded when nested inside narrow `login`/`account` containers.
  - `QSyncMascot.tsx` read `window.matchMedia` during render (hydration mismatch risk) and used `cx`/`cy` on `<rect>`.
  - `admin/queue/page.tsx` and `admin/services/page.tsx` still used raw `<div className="... animate-pulse" />` Suspense fallbacks.
  - All 6 `/organizations/[slug]*` and `/tokens/[id]*` `page.tsx` PPR `<Suspense>` boundaries still used `<OrganizationDetailsSkeleton />` instead of `<QSyncLoading />`.
  - 4 unused-variable lint warnings remained in `page.tsx`, `explore/page.tsx`, `bookings/page.tsx`, and `notifications/page.tsx`.
  - `OrganizationDetailsSkeleton.tsx` and `DashboardSkeleton.tsx` had broken `h-screen w-screen z-50` edits.

## B. Implementation Tasks
- [x] Restore `src/app/layout.tsx` as a Server Component preserving `globals.css`, `metadata`, and root `<Suspense fallback={<QSyncLoading ... />}>`.
- [x] Fix `QSyncLoading.tsx` and `QSyncMascot.tsx` (responsive viewport sizing without `w-screen` overflow, hydration-safe reduced-motion handling, valid SVG `<rect>` coords, accessibility attributes), and restore `OrganizationDetailsSkeleton.tsx` / `DashboardSkeleton.tsx`.
- [x] Update `admin/queue/page.tsx` and `admin/services/page.tsx` `<Suspense>` fallbacks to `<QSyncLoading />`.
- [x] Update all 6 `/organizations/[slug]*` and `/tokens/[id]*` `page.tsx` `<Suspense>` fallbacks and align `loading.tsx` messages.
- [x] Fix inline container `<Suspense>` fallbacks in `account/page.tsx` and `(auth)/login/page.tsx`, and remove unused skeleton warnings in `page.tsx`, `explore/page.tsx`, `bookings/page.tsx`, `notifications/page.tsx`.
- [x] Add non-blocking global navigation progress bar (`src/components/shared/NavigationProgress.tsx`) for client `<Link>` transitions / Slow 3G feedback without hiding usable visible content.

## C. Verification
- [x] Run `npm test` (11/11 SMS & SMS-relay unit tests passed; `cancel-walkin-token.test.mjs` skipped due to missing Supabase env vars).
- [x] Run `npm run lint` (`exit 0`, 0 errors, 0 warnings).
- [x] Run `npm run typecheck` (`exit 0`).
- [x] Run `npm run build` (`exit 0`, all 22 routes built).
- [x] Probe live `npm run start` production SSR/PPR HTML responses (`<title>`, `.css`, `QSyncLoading` fallback HTML, and `307` auth guards verified across routes).
- [!] Browser automation & Slow 3G throttling verification — Blocked: Chrome DevTools MCP failed to connect (`ENOENT` on `C:\Users\HP\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`).
