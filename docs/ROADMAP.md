# Roadmap

One milestone at a time. Each ends with: lint, typecheck, tests and build run; untested items listed; PROGRESS.md updated; **user approval before the next milestone**.

Global definition of done (applies to M2–M8): `lint` clean, `typecheck` clean, relevant tests pass, `build` succeeds, no secrets committed, docs updated, no fake controls, sample content labelled.

---
## M1 — Project Foundation and Planning ✅
Scope: analyse requirements, challenges, MVP, architecture, folders, design system, 3D architecture, data model, docs, acceptance criteria.
Acceptance:
- [x] All 8 doc files exist and cross-reference each other.
- [x] CLAUDE.md is concise and links to the docs.
- [x] Every milestone below has acceptance criteria.
- [x] Package versions checked against npm.
- [x] No application code or scaffolding created.

---
## M2 — Core Website UI/UX ✅ (done 2026-12-02; untested items listed in PROGRESS.md)
Added by decision: English and Bahasa Malaysia (next-intl).
Scope: scaffold Next.js app; design tokens and fonts; layout; Home, Listing, Details, About/Contact; typed sample data; non-3D property information; gallery; 3D slot placeholder.
Acceptance:
- [x] App runs locally; commands recorded in CLAUDE.md and README.
- [x] Exact dependency versions pinned; TypeScript 7 vs 5.x decision recorded.
- [x] Tokens, Manrope and Inter applied via Tailwind; contrast values recorded in DESIGN_SYSTEM.md.
- [x] Listing filters (price, type, bedrooms, availability) and sort actually work and sync to the URL.
- [x] Details page shows all property fields, photos gallery, room info, amenities, agent contact; `verified` flags honoured; Sample badge present.
- [x] 3D slot shows a poster/gallery placeholder (clearly not a live viewer).
- [x] Responsive checked visually at 375 and 1280 (768 rendered, not closely reviewed). Keyboard support implemented; not verified with a manual keyboard walkthrough.
- [x] Unit tests for formatters, filters, data validation. Lint, typecheck, build pass.
- [x] No placeholder button without function.

---
## M3 — Interactive 3D House Engine ✅ (approved)
Scope: `PropertyModelSpec`, viewer shell, procedural double-storey terrace house, core controls, fallbacks.
Acceptance:
- [x] Spec types and validators with tests (rooms ↔ floors ↔ presets integrity).
- [x] Procedural house contains walls, floors, doors, windows, removable roof, living room, kitchen, bedrooms, bathrooms, stairs, basic furniture.
- [x] Orbit, zoom, pan with sensible limits; reset camera works.
- [x] Roof toggle, ground/upper floor select, interior/exterior mode, room select (click and list) all work and update the store.
- [x] Viewer lazy-loaded; loading indicator; error boundary; WebGL-unavailable → gallery fallback; retry works.
- [x] `frameloop="demand"`; no continuous rendering when idle (verified).
- [x] Touch: one-finger orbit, two-finger pan/zoom, page scroll still reachable; tested on a real or emulated touch device and reported. _(Emulated touch in Chrome at 375px; real iPhone checked by the user.)_
- [x] Adaptive quality tiers implemented; "Sample — illustrative" label visible in the viewer.
- [x] Details page renders fully with the viewer disabled.

---
## M4 — Advanced Property Exploration ✅ (approved)
Scope: dollhouse, walls toggle, hotspots, smooth transitions, interactive floor plan, guided tours, GLB adapter.
Acceptance:
- [x] Dollhouse view hides roof and upper obstructions and frames the whole house.
- [x] Wall visibility toggle where appropriate (per floor). _(Cut-away applies to every visible floor; GLB walls are hidden rather than cut.)_
- [x] Hotspots from data open info panels, keyboard-accessible, hidden when occluded or in other floors.
- [x] Camera transitions are smooth, cancellable by input, instant with reduced motion.
- [x] Interactive floor plan: clicking a room selects it in 3D and vice versa.
- [x] Guided tour from data with play/pause/next/stop and captions.
- [x] `GlbAdapter` loads a small test GLB following ASSET_PIPELINE and drives the same controls with no shell changes. _(Adding it meant one line in the adapter list; the shell was separately reorganised to stop layout shift.)_
- [x] Tests for tour sequencing and store transitions.

---
## M5 — Virtual Walkthrough ✅ (approved 2026-12-04)
Scope: first-person walkthrough mode.
Acceptance:
- [x] Desktop: WASD/arrow keys + mouse look (pointer lock with escape exit). _(Drag to look also works without pointer lock.)_
- [x] Mobile: virtual joystick + drag look; tested on a real device and reported. _(iPhone 14 Plus, 2026-12-02.)_
- [x] Simple collision from walkable bounds (no walking through walls or out of bounds); stairs traversable or room-teleport alternative. _(Both: walkable stairs and "Go to room".)_
- [x] Clear enter/exit controls and on-screen help; room label updates as you move.
- [x] Performance acceptable on a mid-tier phone (frame rate recorded). _(iPhone 14 Plus reported as good with `?fps`; no exact number given. An Android mid-tier phone is still untested.)_

---
## Rebrand — UmarAhsan Legacy Hartanah ✅ (approved 2026-12-05)
Small step between M5 and M6, decided 2026-12-04.
Acceptance:
- [x] Site brand UmarAhsan Legacy Hartanah in header, footer, page titles, Open Graph and share image (EN and BM); Ruang360 used as the 3D feature name.
- [x] Brand yellow accent token with measured contrast; primary buttons use it with charcoal text.
- [x] Real agent name, phone and WhatsApp; no placeholder notice.
- [x] Lint, typecheck, unit tests, e2e and build pass.

---
## M6 — Agent Contact and Viewing Requests ✅ (pending approval)
Scope: viewing request form, sharing, contact actions.
Acceptance:
- [x] Form collects only name, up to 3 preferred slots (date + morning/afternoon/evening), optional message, property reference, consent. No phone or email field (WhatsApp provides the number), no financial data, no IC numbers. _(Changed 2026-12-04 from "phone and/or email".)_
- [x] Pre-registration properties show "Register interest" with the same form, without time slots.
- [x] Client and server validation; accessible error messages. _(Honeypot and rate limit moved to M7: with WhatsApp delivery our server sends nothing, and bots cannot press Send in WhatsApp.)_
- [x] Delivery route: WhatsApp deep link `wa.me/<agent>?text=…` with the request pre-filled; success and failure states; phone shown for people without WhatsApp.
- [x] Share button (Web Share API with copy-link fallback) and per-property URL; WhatsApp contact link. _(Also per-property Open Graph title and description.)_
- [x] Privacy notice (PDPA aware) shown; no secrets in client bundle.
- [x] Tests for validation and server action. _(Server action unit-tested directly for every listing status; browser tests with and without JavaScript.)_

---
## M7 — Agent Dashboard and Property Management
Scope: authenticated agent area; Supabase backend.
Acceptance:
- [ ] Agent authentication; dashboard routes protected server-side.
- [ ] Property create/edit/publish/unpublish; availability status changes.
- [ ] Photo and GLB upload with size and type validation; asset checklist from ASSET_PIPELINE enforced.
- [ ] Viewing requests list with status.
- [ ] If requests are stored here: honeypot and rate limit on the submit route (moved from M6).
- [ ] Row Level Security policies written and tested; service key server-only.
- [ ] Listing/details pages read from Supabase through the same data abstraction.
- [ ] Measurement `verified` flag editable and respected publicly.

---
## M8 — Testing, Optimization and Deployment
Scope: quality gates and release.
Acceptance:
- [ ] Unit tests green; Playwright smoke for key pages and viewer controls.
- [ ] Lighthouse performance/accessibility/SEO budgets defined and met (targets recorded); 3D bundle only loaded on demand.
- [ ] Real-device mobile testing (iOS Safari, Android Chrome) recorded.
- [ ] Accessibility audit (keyboard, screen reader spot-check, contrast).
- [ ] Security review (env vars, RLS, validation, headers).
- [ ] Agent's REN number and registered agency firm shown on the site (required before public launch).
- [ ] Vercel deployment with env configured; production URL smoke-tested.
- [ ] Final report lists everything that could not be tested.
