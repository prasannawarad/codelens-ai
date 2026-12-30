# Frontend Polish Completion Plan

**Goal:** Close the gaps between `2026-10-19-frontend-responsive-polish.md` and what the branch actually ships, and prove it in a real browser.

**Spec:** `docs/superpowers/plans/2026-10-19-frontend-responsive-polish.md` (the original plan; authority on conflicts).

## Global Constraints

- Client build (`cd client && npm run build`) must stay clean.
- Do not change API contracts, server code, or `golden` files. Score bands stay 0–40 / 41–70 / 71–85 / 86–100.
- Keep both `vercel.json` files untouched.
- No new dependencies.
- Color is never the only signal: severity/score chips always carry text (and an icon/glyph).
- Touch targets >= 44px on viewports < 768px; no horizontal page scroll at 360px.
- Motion must be disabled under `prefers-reduced-motion: reduce`.
- Existing desktop flow `e2e/flow.js` must keep passing unmodified.

### Task 1: Responsive browser check

**Files:** Create `e2e/responsive.js`; modify `e2e/package.json` (add script `test:responsive`: `node responsive.js`).

- [ ] Follow `e2e/flow.js` conventions (puppeteer-core, `APP_URL`, `API_URL`, `CHROME_PATH`). Log in as the seeded demo account (`demo@codelens.dev` / `codelens-demo`) through the API, store the session the way `AuthContext` does, and discover project and audit ids through the API.
- [ ] Create a temporary project through the API with a file whose name is over 80 characters without spaces, containing code that triggers demo-engine issues, run an audit on it and wait for completion; delete the project at the end, including on failure.
- [ ] At widths 360, 390, 768, 1280 visit Login, Register, Dashboard, ProjectView (with a file open), AuditReport, Timeline, Settings, for both the seeded and long-filename projects where applicable. Assert `document.documentElement.scrollWidth <= window.innerWidth`.
- [ ] Below 768px assert every visible `button`, `select`, `summary`, text input, `nav a`, `a.btn-ghost`, `a.btn-primary` is at least 44px high, buttons at least 44px wide, and every visible text input/textarea has computed font size >= 16px. Repeat for the New project and Add files modals.
- [ ] At 390px assert: the bottom nav has Dashboard, Settings and Sign out; scrolling to the bottom leaves the last content element above the bar; the ProjectView file list toggles through a button with `aria-expanded`.
- [ ] With reduced motion emulated, assert no element has a computed animation or transition duration above 0.01s.
- [ ] Collect every failure instead of stopping at the first, print each with width, page and element, save screenshots to `e2e/shots/responsive/`, and exit 1 if any failed.

### Task 2: App shell, touch targets and forms

**Files:** Modify `client/src/App.jsx`, `client/src/index.css`, `client/src/components/AuthLayout.jsx`, `client/src/components/FileUploader.jsx`.

- [ ] Bottom tab bar has three entries: Dashboard, Settings, Sign out (a button). Header Sign out and username pill show only at `md+`.
- [ ] One rule in the existing `max-width: 767px` block gives `button`, `select`, `summary`, `.field`, `.btn-primary`, `.btn-ghost` a 44px minimum height, and buttons a 44px minimum width. Replace the narrower rules it supersedes.
- [ ] `<main>` bottom padding accounts for `env(safe-area-inset-bottom)`; sticky header respects the top inset; full-height containers use `dvh`.
- [ ] Every text input and textarea is 16px below `md`, including the FileUploader code textarea, whose `!text-xs` currently wins.
- [ ] AuthLayout: below `lg` show a compact brand panel (logo plus the one-line headline), not only the logo.

### Task 3: Project workspace

**Files:** Modify `client/src/pages/ProjectView.jsx`, `client/src/components/CodeViewer.jsx` (only if needed).

- [ ] Below `lg` the file list collapses through a header button with `aria-expanded` and `aria-controls`; open by default, collapses after a file is opened on small screens; always visible at `lg+`.
- [ ] Open-file tabs scroll horizontally with scroll snap; tab close buttons get an accessible name.
- [ ] Severity filter chips render the `SEVERITY_META` glyph and label and expose `aria-pressed`.
- [ ] The file filter input is 16px below `md`; the empty-viewer hint does not say "on the left" on small screens; long repo and project names never overflow.
- [ ] Toasts (`client/src/components/Toaster.jsx`) sit above the bottom tab bar and safe-area inset below `md`, never covering it.

### Task 4: Report, dashboard, skeletons and gauge

**Files:** Modify `client/src/pages/AuditReport.jsx`, `client/src/pages/Dashboard.jsx`, `client/src/pages/DebtTimeline.jsx`, `client/src/components/Skeleton.jsx`, `client/src/components/ScoreGauge.jsx`, `client/src/index.css`.

- [ ] Skeleton uses a moving shimmer gradient instead of `animate-pulse`, disabled under reduced motion. Timeline loading uses Skeleton instead of the "Loading…" text.
- [ ] ScoreGauge shows the band label by default and has a soft glow in the band color; no glow or label when the score is null. The small sub-score gauges must stay legible.
- [ ] The Dashboard project ring shows its band name as text.
- [ ] AuditReport action buttons wrap to a full-width grid on mobile; page headings scale with `clamp()`; severity group headings include the glyph.
- [ ] The AuditReport file filter select never exceeds its container, even with an 80+ character filename (it overflows at 768px today).
- [ ] Toasts have an opaque backing so content underneath never shows through the text.

### Task 5: Verification

- [ ] `e2e/responsive.js` and `e2e/flow.js` pass against the running stack.
- [ ] `cd server && npm test` and `cd client && npm run build` pass.
- [ ] Document the new check in CLAUDE.md and tick completed steps in both plans.
