# Frontend Responsive + Color/UX Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Make the CodeLens client look like a polished startup product on every device, with a consistent, self-explaining color system for severity and scores.

**Architecture:** Keep the existing React/Vite/Tailwind v4 stack and the "ink + volt" dark theme. Centralize semantic colors in `lib/score.js` + `@theme` tokens, add a mobile navigation pattern to the app shell, convert tables/dense rows to stacked cards below `md`, and verify with a real browser at 360/390/768/1280px.

**Tech Stack:** React 18, Tailwind CSS v4 (`@theme`), Vite 6, Recharts. No client unit-test suite exists (per project CLAUDE.md) — verification is `npm run build` + browser checks at fixed viewports.

**Spec:** Agreed in chat 2026-10-19 (scope: mobile layout, semantic color system, perceived speed/UX polish; landing page is out of scope).

**Status:** Complete 2026-12-29. Gaps were closed by `2026-12-29-frontend-polish-completion.md`. Accepted deviations: Dashboard stats stay `grid-cols-3` on phones (three tiles fit at 360px), and severity/score colors live in `lib/score.js` instead of `@theme` tokens (one source of truth; the charts need hex values).

## Global Constraints

- Client build (`cd client && npm run build`) must stay clean.
- Do not change API contracts, server code, or `golden` files. Score bands stay 0–40 / 41–70 / 71–85 / 86–100 (spec §10).
- Keep the SPA rewrite in both `vercel.json` files untouched.
- No new runtime dependencies.
- Color is never the only signal: severity/score chips always carry text (and an icon/glyph).
- Touch targets >= 44px on viewports < 768px; no horizontal page scroll at 360px.

## Review Focus

- 360px-wide viewport: header, tabs, tables, code viewer must not cause page-level horizontal scroll.
- Long filenames / long issue titles must truncate or wrap, not overflow cards.
- Empty states (no projects, no issues, no audits) must still render sensibly on mobile.
- Reduced-motion users: animations must be disabled via `prefers-reduced-motion`.
- iOS Safari: safe-area insets and 100vh issues for sticky header / bottom nav.

---

### Task 1: Semantic color tokens + severity/score helpers

**Files:**
- Modify: `client/src/index.css` (add severity/score tokens, reduced-motion rule, safe-area, `.chip` component)
- Modify: `client/src/lib/score.js` (add `SEVERITY_META`, keep existing exports)
- Modify: `client/src/components/IssueCard.jsx`

**Interfaces:**
- Produces: `SEVERITY_META[severity] -> { label: string, glyph: string, chip: string, bar: string }`; `.chip` CSS class.
- `scoreBand` and `SEVERITY_STYLES`, `SEVERITY_ORDER` keep their current signatures.

- [x] Add `SEVERITY_META` (critical/high/medium/low) with distinct hue + glyph (●▲◆○ style) in `score.js`.
- [x] Add a left accent bar to `IssueCard` colored by severity so lists scan at a glance; render glyph + label in the chip.
- [x] Add `@media (prefers-reduced-motion: reduce)` rule disabling `.rise`, `.pulse-dot` and transitions.
- [x] Run `cd client && npm run build` — expect success.
- [x] Commit: `feat(client): semantic severity colors with glyphs and reduced-motion support`

### Task 2: Responsive app shell (mobile nav)

**Files:**
- Modify: `client/src/App.jsx` (`Shell`)
- Modify: `client/index.html` (`viewport-fit=cover`, `theme-color`)

**Interfaces:**
- Produces: `Shell` renders a fixed bottom tab bar (Dashboard / Settings / Sign out) below `md`, and the inline nav at `md+`.

- [x] Hide inline nav + username pill below `md`; add bottom tab bar with 44px+ targets and `pb-[env(safe-area-inset-bottom)]`.
- [x] Add bottom padding to `<main>` on mobile so content clears the tab bar; reduce horizontal padding to `px-4` on mobile.
- [x] Build clean; verify in browser at 390px that nav works and nothing is hidden behind the bar.
- [x] Commit: `feat(client): mobile bottom navigation and safe-area support`

### Task 3: Tables → cards on mobile

**Files:**
- Modify: `client/src/components/MetricsPanel.jsx`, `client/src/pages/DebtTimeline.jsx`

- [x] Below `md`, render each table row as a stacked card (label/value pairs); keep table at `md+`.
- [x] Build clean; check 360px for no horizontal scroll.
- [x] Commit: `feat(client): stacked card layout for tables on small screens`

### Task 4: Page-by-page responsive pass

**Files:**
- Modify: `client/src/pages/Dashboard.jsx`, `ProjectView.jsx`, `AuditReport.jsx`, `Settings.jsx`, `Login.jsx`, `Register.jsx`, `client/src/components/AuthLayout.jsx`, `Modal.jsx`, `FileUploader.jsx`, `GitHubImport.jsx`

- [x] ProjectView: stack file list / code / issues panel below `lg` with the file list collapsible; make tabs scroll with snap.
- [x] AuditReport + Dashboard: stats grids use `grid-cols-2` at small widths, headings scale with `clamp`; action buttons wrap full-width on mobile.
- [x] Modal: full-width sheet from bottom on mobile (`max-h-[90dvh]`, scrollable).
- [x] Auth pages: compact brand panel on mobile, inputs `text-base` (prevents iOS zoom).
- [x] Build clean; commit: `feat(client): responsive layouts across all pages`

### Task 5: Perceived speed + polish

**Files:**
- Modify: `client/src/components/Skeleton.jsx`, `ScoreGauge.jsx`, `Dashboard.jsx`, `AuditReport.jsx`

- [x] Shimmer skeleton variant used for dashboard cards and report header while loading.
- [x] Score gauge: add band label by default on report/dashboard and a colored glow ring; ensure gauge scales on 360px.
- [x] Color legend (score bands + severities) component shown on report page so colors are self-explanatory.
- [x] Build clean; commit: `feat(client): skeleton loaders, score legend and gauge polish`

### Task 6: Browser verification

- [x] Start stack (`server` dev + worker + Redis/Postgres, `client` dev), seed demo account.
- [x] Check Login, Dashboard, ProjectView, AuditReport, Timeline, Settings at 360, 390, 768, 1280px; assert `document.documentElement.scrollWidth <= innerWidth` on each.
- [x] Fix any overflow found; run `cd server && npm test` unaffected; final `npm run build`.
- [x] Update CLAUDE.md only if commands/architecture changed (not expected).
