# Progress

_Last updated: 2026-12-05_

## Current status
**M1–M5 and the rebrand approved. M6 complete (pending your approval).**

## Completed

### M1 — Project Foundation and Planning
Eight planning documents written; MVP, architecture, folder structure, design system, 3D architecture, data model and milestone acceptance criteria defined.

### M2 — Core Website UI/UX
- Next.js 16.4.6 App Router app, TypeScript 6.0.3, Tailwind 4.3.3, exact pinned versions (`.npmrc` has `save-exact=true`).
- English and Bahasa Malaysia via next-intl (`/en`, `/ms`), working language switcher that keeps path and query string, per-locale metadata.
- Design tokens (palette, Manrope, Inter) in `src/app/globals.css`; contrast checked with `scripts/contrast.mjs` (results in DESIGN_SYSTEM.md).
- Pages: Home, Properties (URL-driven filters and sort, empty state), Property details (facts, description, gallery with lightbox, rooms, floor plans, amenities, agent card, share link), About & contact, localized 404 and error pages.
- 3 labelled sample properties, placeholder agent, labelled placeholder images. Measurements show an "Indicative" badge while unverified.
- 3D viewer slot is an honest non-interactive placeholder (no fake controls).
- Data access goes through `src/lib/data.ts` so Supabase can replace the static data later.
- 25 unit tests (filters, URL round-trip, data integrity, formatters, contact links, en/ms key parity).

### M2 polish (done after review)
- "Request viewing" button on property pages (jumps to the agent section; real link, no form until M6).
- hreflang alternates and canonical links, `sitemap.xml`, `robots.txt`, Open Graph tags, plain brand share image (`/{locale}/opengraph-image`, no property imagery). Set `NEXT_PUBLIC_SITE_URL` in production.
- Home shows all sample listings; calmer placeholder drawing (generic house outline, still labelled "Placeholder photo"); lightbox closes on backdrop click; removable active-filter chips.
- Playwright browser tests (15) covering menu, language switch, filters/chips/empty state, lightbox, copy link, request-viewing jump, 404s, hreflang/sitemap/robots, share image, no sideways scroll and 44px touch target at 375px.
- git repository initialised (local only).

### M3 — Interactive 3D House Engine
- `PropertyModelSpec` (`src/viewer/spec/types.ts`): floors, rooms, walls with door/window openings, stairs, furniture, roof, camera presets, all plain data. Validators (`validate.ts`) check ids, references, wall axes, opening fit/overlap, footprint bounds, and that the property's room list matches the model (`crossCheckRooms`).
- Sample spec `src/data/specs/sample-terrace.ts`: generic 6 m x 14 m double-storey terrace, 10 rooms (living, dining, kitchen, common bathroom, utility; master bedroom, 2 bedrooms, 2 bathrooms upstairs), 16-step stair with stairwell gap, gable roof, 20 furniture items. Labelled illustrative; dimensions are model sizes, never measurements. A "Utility area" room was added to the sample property's room list to match.
- Procedural adapter: pure layout maths (`procedural/layout.ts`: walls split around openings, slabs, stairs, furniture parts, roof prism), merged into one geometry per floor and material (few draw calls). The shell renders through the `ModelAdapter` interface only.
- Viewer shell (`src/viewer/Viewer.tsx`): R3F canvas with `frameloop="demand"`, orbit/zoom/pan with per-mode limits and pan clamped near the house, keyboard control when focused (arrows rotate and tilt, Shift for bigger steps, + and − zoom), visible "Sample — illustrative model" label.
- Controls (each calls one store action): Exterior/Interior, All/Ground/Upper floor, roof show/hide (disabled with a reason when a lower floor is shown), reset camera, zoom in/out, quality (Auto/Low/Medium/High), room list. Clicking a room's floor in 3D selects it (walls and slabs block clicks; drags are ignored). The selected-room panel shows floor and model size with a "not a measurement" note.
- Per-viewer zustand store (`store/viewerStore.ts`) and pure visibility rules (`spec/visibility.ts`).
- Quality tiers (`capabilities.ts`): low/mid/high from cores, memory and touch, setting pixel-ratio cap, antialiasing and shadows.
- Loader (`ViewerLoader.tsx`): lazy `next/dynamic` (three.js chunk 253 KB gzipped, loaded only on pages with a model), loading state, WebGL check, error boundary, lost-GPU-context handling, fallback with "Try again" and "View photos" (jumps to the gallery). `<noscript>` note. Viewer text is sent to the browser only on pages with the viewer.
- `NEXT_PUBLIC_DISABLE_3D=true` turns the viewer off (static panel instead). Properties without a model keep the M2 static panel.
- 23 new unit tests (spec validity and integrity, broken-data detection, wall cutting, stair heights, furniture rotation, visibility, store transitions, tiers) and 11 new browser tests.

### M4 — Advanced Property Exploration
- **Dollhouse view:** roof off, floors laid side by side on the ground (ground floor left, upper floor right as seen from the front) with floating floor labels; framed by its own camera preset. Selecting a room highlights it without moving the camera; choosing a floor switches to the interior view of that floor.
- **Cut-away walls** toggle: generated walls are cut to 1 m (window glass dropped); GLB walls are hidden (a file cannot be cut).
- **Hotspots** (data in the spec): HTML buttons placed in 3D, keyboard-focusable, hidden by walls in front of them, on hidden floors and in the exterior view. They open an info panel (Escape or Close). Sample text starts with "Sample note." / "Nota contoh."
- **Smooth camera moves** (0.9 s ease) between presets; pointer, wheel or touch on the 3D area cancels a move; instant with reduced motion.
- **Interactive floor plan** (SVG from the spec: rooms, walls with door gaps, windows, stairs, "Front" marker). Rooms are buttons (click, Enter, Space) sharing selection with the 3D view and room list. Labelled "Plan of the illustrative model, not a real floor plan."
- **Guided tour** from data (5 steps: exterior, living, kitchen, master bedroom, dollhouse) with captions, Previous/Play/Pause/Next/Stop. It advances by itself, pauses on the last step, and pauses when the user drags the view or changes a control.
- **GLB adapter:** loads a GLB per ASSET_PIPELINE (Draco off so nothing is fetched from a CDN), maps `FLOOR_n_*`, `STAIRS_n`, `ROOM_*` and `ROOF` nodes to the spec and applies the same visibility, dollhouse offsets, cut-away and room highlight. Hidden parts move to an unused layer, because three.js raycasts invisible objects. Test file `public/models/sample-terrace.glb` (110 KB, 1,576 triangles) is generated from the same sample spec by `npm run model:test-glb`. Technical test page `/en/model-test` (noindex, not linked, not in the sitemap).
- **GLB validation** (ASSET_PIPELINE section 5): `npm run model:validate -- <file.glb> <specId>` checks required node names, triangle budget and file size; the same check runs in the unit tests.
- **Layout stability:** the toolbar, tour controls, floor plan and room list now render immediately (disabled until the 3D is ready); only the 3D scene is lazy-loaded. This removed a layout shift that could push anchor targets (e.g. "Request viewing" → Agent) out of view. If 3D fails, the floor plan and room list still work.
- 18 new unit tests (66 total) and 11 new browser tests per desktop browser (101 total across Chrome, Firefox, WebKit and the 375px touch project).

### M5 — Virtual Walkthrough
- **Walkthrough page** `/[locale]/properties/[slug]/walkthrough`, entered from "Walk through the model" in the property's 3D section; "Exit walkthrough" returns to the model. Only shown for models with walkthrough settings; other properties return 404.
- **Desktop:** W A S D or the arrow keys to walk (← → turn), drag to look, or click the view to lock the mouse for mouse look (Esc releases it, with an on-screen reminder).
- **Touch:** a joystick at the bottom left to walk (shown on touch screens only) and a finger drag anywhere else to look. The 3D area does not scroll the page; the rest of the page does.
- **Collision is derived from the spec** (no separate collision data): floor slabs, walls with door gaps (window sills stay solid), furniture taller than a step, and stairs as a walkable slope whose sides are solid. The walker cannot leave the house, walk through walls or furniture, or fall into the stairwell. Spec gains only `walkable` (start point and heading, eye height 1.6 m, body radius 0.25 m, step 0.35 m).
- **Stairs are walkable**, and "Go to room" jumps to a free spot in any room (all rooms are checked by a test). "Back to the entrance" returns to the start.
- **On-screen help** (open on arrival, "Show help"/"Hide help" to toggle), and a location label ("Ground floor · Living room", "Stairs") announced politely to screen readers.
- **Frame rate:** rendering is on demand (nothing renders while standing still). Add `?fps` to the address to show frames per second; walking speed does not depend on frame rate.
- **Sample house change:** the living/dining opening moved left (in line with the front door, clear of the sofa) and a second opening was added at the foot of the stairs, so the stairs rise from the living room. The test GLB was regenerated.
- Viewer refactor: lights, ground, model adapter and loading/error pieces are shared (`src/viewer/HouseScene.tsx`); model adapters accept no room-click handler in the walkthrough.
- 22 new unit tests (88 total) and 9 new browser tests per desktop browser plus one touch test (129 total).

## Verification run for M2
| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` | 25/25 pass (see known issue on test pool) |
| `npm run test:e2e` | 15/15 pass (Chrome, desktop + 375px mobile project) |
| `npm run build` | pass, 15 pages generated |
| Production server HTTP checks | `/`→`/en` redirect, all pages 200, unknown paths and unknown slugs 404 |
| Filters/sort on live HTML | type, beds, price, availability, sort, empty state, ms locale all verified |
| Responsive visual check | 1280, 768 and 375 reviewed visually (375 via iframe) |

### Not tested (be aware)
- Screen reader testing and real-device (phone) testing. The mobile project emulates a 375px viewport with touch in desktop Chrome; it is not a real phone.
- Full keyboard-only walkthrough by a person (menu, lightbox and focus return are covered by automated tests).
- Browsers other than Chrome (Safari, Firefox).
- Lighthouse / Web Vitals (planned M8).

## Verification run for M3
| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` | 48/48 pass |
| `npm run test:e2e` | 71/71 pass on a fresh production build, run twice: Chrome desktop, 375px touch (Chrome), Firefox, WebKit (Safari engine) |
| `npm run build` | pass |
| Idle rendering | render counter unchanged over 1.5 s idle (automated test) |
| Controls | roof, mode, floor, zoom, reset, quality, room list and 3D click selection (automated tests) |
| Fallbacks | WebGL blocked: fallback, retry recovers. GPU context lost: fallback, retry recovers. No-JS page complete (automated tests) |
| Touch | emulated one-finger orbit and two-finger pinch via Chrome DevTools touch events at 375px (automated test) |
| Visual | exterior, roof off, ground interior and selected rooms reviewed by screenshot at 1280 and 375 |
| Keyboard | 3D area has a name and role, takes focus, arrows rotate, + zooms, Tab moves on (automated, all three engines) |
| Real phone | iPhone Safari on the dev server via Wi-Fi: loads and works (user check). Needed `allowedDevOrigins` fix for LAN access |
| `NEXT_PUBLIC_DISABLE_3D=true` | built and served: terrace page shows the static panel, no viewer, rest of page intact |

### Not tested in M3 (be aware)
- Real iPhone (Safari, over Wi-Fi to the dev server): viewer loads and works; reviewed by the user, who approved M3. Android phones and tablets not tested. Real Safari on Mac/iPhone (WebKit on Windows is the same engine, not the same browser). Low-end GPUs.
- Frame rate on a real mid or low-end device; tier thresholds are an educated guess.
- A person using a screen reader (names, roles and pressed states are covered by automated tests).

## Verification run for M4
| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` | 66/66 pass |
| `npm run test:e2e` | 101/101 pass, three consecutive runs (Chrome desktop, 375px touch, Firefox, WebKit) |
| `npm run build` | pass (19 static pages including `/en/model-test`, `/ms/model-test`) |
| `npm run model:validate` | test GLB: all required nodes present, within budgets |
| Visual | dollhouse, cut-away, hotspot panel, tour caption, floor plan, GLB exterior and GLB dollhouse reviewed by screenshot; GLB and generated house render identically; no sideways scroll at 375px in EN and BM |

### Not tested in M4 (be aware)
- Real phones for the new features (dollhouse, hotspots, tour, floor plan); only the M3 viewer was checked on an iPhone.
- A real Blender-exported GLB with Draco or meshopt compression; the test GLB is generated and uncompressed.
- Screen reader reading of the floor plan and hotspots by a person (roles, names and pressed states are covered by automated tests).

## Verification run for M5
| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` | 88/88 pass |
| `npm run test:e2e` | 129/129 pass, two consecutive runs (Chrome desktop, 375px touch, Firefox, WebKit) |
| `npm run build` | pass (part of the e2e run) |
| `npm run model:validate` | regenerated test GLB: all required nodes present, within budgets |
| Frame rate (this PC, headless Chrome, `?fps`, walking) | desktop 1280px "high" tier ~100 fps; 375px phone emulation "mid" tier ~100 fps; same with CPU slowed 4× ~100 fps. Not a phone measurement. |
| Visual | desktop and 375px screenshots: help card, location label, joystick, controls; no sideways scroll at 375px (BM) |
| Real phone | iPhone 14 Plus (Safari, dev server over Wi-Fi): walkthrough tested by the user; frame rate reported as good via `?fps` (no exact number recorded) |

### Not tested in M5 (be aware)
- An Android phone, and a lower-end phone than the iPhone 14 Plus.
- Pointer lock in a real desktop browser by a person (automated tests cover drag look; headless browsers do not grant pointer lock reliably).
- A screen reader user moving through the walkthrough (the "Go to room" list is the accessible way to move between rooms).

### Rebrand (between M5 and M6, 2026-12-04)
- Site brand is now **UmarAhsan Legacy Hartanah**; **Ruang360** is the name of the 3D viewing feature. Header and footer show a text wordmark with a yellow brand mark (no logo file). Page titles, Open Graph site name and the share image use the brand name from `common.siteName`.
- Brand accent token `brand` #E8B931 (hover #D4A21C): primary buttons are now yellow with charcoal text. Yellow is a fill only, never text on light backgrounds (see DESIGN_SYSTEM.md).
- Real agent details (consent given): name "UmarAhsan", phone and WhatsApp 017-582 1684. No email, no photo. REN number and agency firm still missing (required before public launch, M8).
- Home and About text no longer say 3D is "coming"; they introduce Ruang360 3D viewing.
- Tests: the agent unit test now checks the real contact links; a browser test checks the brand in the title and header and the agent's WhatsApp and phone links.

### M6 — Agent Contact and Viewing Requests (2026-12-05)
- **Request form** in a new `#request` section on property pages ("Request viewing" in the header jumps there). Fields: name, up to 3 preferred slots (date + morning 09:00–12:00 / afternoon 12:00–17:00 / evening 17:00–20:00), optional message, consent. No phone, email, IC or financial fields.
- **Booking window** from tomorrow to 30 days ahead, counted in Malaysia time (`Asia/Kuala_Lumpur`) whatever the server's or browser's time zone; settings are data in `src/data/viewing.ts` (windows, range, max slots, excluded weekdays).
- **Validation** in one pure module (`src/lib/viewing.ts`) used by the browser (instant feedback) and by the server action (`properties/[slug]/actions.ts`), which re-checks everything and decides the form type and agent itself. Errors: summary list at the top (focused, links to fields, in form order) plus a message under each field (`aria-invalid`, `aria-describedby`).
- **Delivery**: the server returns a `wa.me/60175821684?text=…` link with the request written out in the page language (property name, slots, name, message, listing link). The person presses "Open WhatsApp" and then Send; the website does not save anything. "Edit request" (a native `<details>`, so it works without JavaScript) reopens the filled form; the old link is hidden as soon as the form is changed, while a change is being checked, and when a change fails the check. The agent's phone is shown for people without WhatsApp.
- **Works without JavaScript** (the server action re-renders the form with errors or the WhatsApp link).
- **Pre-registration**: new listing status `pre-registration` (badge, filter). Such listings get "Register interest" and the same form without time slots. Sold and rented listings get no form, only the agent card.
- **Privacy notice** page `/[locale]/privacy` (EN/BM, in the sitemap, linked from the form and the footer), marked as a draft to be reviewed before launch.
- **Share**: "Share" (only where the browser has a share sheet, Web Share API) and "Copy link" (always), both with the clean property address (no query string or #fragment). Property pages now have their own Open Graph title, description and URL (site name and locale kept).
- Reviewed by Codex and Gemini; all their findings were confirmed and fixed (stale WhatsApp link after editing, no-JS editing, privacy wording about the server step, browser-safe Malaysia date, capped echo of oversized input, copy option next to Share, error ids and scroll offset, duplicate screen-reader announcements, Malay time-of-day wording, direct tests of the server action).
- 20 new unit tests (108 total) and 10 new browser tests per desktop browser (156 total).

## Pending
- M7–M8 (see ROADMAP.md).

## Technical decisions
| # | Decision | Reason |
|---|---|---|
| D1 | Next.js App Router, server-render all property info; 3D as lazy client island | SEO, accessibility, works without 3D |
| D2 | 3D shell consumes `PropertyModelSpec` + `ModelAdapter` | Swap procedural for GLB without rebuilding the site |
| D3 | `frameloop="demand"` + adaptive quality tiers | Battery, mobile performance |
| D4 | Zustand only for viewer state | Avoid unnecessary state libraries |
| D5 | Supabase deferred to M6/M7; typed static data first | Avoid overengineering |
| D6 | Measurements carry `verified` + `source`; `isSample` forces badge | Honest representation |
| D7 | React 19.3.x | R3F 9.8 peer range is `react >=19 <19.4` |
| D8 | **TypeScript 6.0.3, not 7.0.2** | typescript-eslint 8.74 requires `typescript <6.1.0` |
| D9 | next-intl 4.16.2 for EN/BM, `localePrefix` always (`/en`, `/ms`) | User asked for both languages; supports Next 16 |
| D10 | Next.js Cache Components left **off** | Optional; scaffold enabled it by default, adds complexity not needed yet |
| D11 | Tailwind via `@tailwindcss/turbopack` loader (scaffold default) | Matches Next 16 scaffold; build verified |
| D12 | Listing filters are a plain GET form | URL is source of truth, works without JS, shareable |
| D13 | Only needed message namespaces sent to the client | Smaller page payload |
| D14 | No placeholder contact details invented | Agent phone/WhatsApp/email unset until real details supplied |
| D15 | motion not installed yet | Nothing needs it until M4 transitions |
| D16 | Spec data in `src/data/specs`, viewer code in `src/viewer` | Data separate from rendering, per architecture |
| D17 | Walls defined explicitly in data (not inferred from rooms) | Predictable openings, no overlapping walls |
| D18 | One zustand store per viewer instance (vanilla store + context) | No shared global state; easy to unit test |
| D19 | No runtime FPS monitor; detected tier plus a user Quality select | With on-demand rendering, FPS readings are meaningless |
| D20 | Camera presets apply instantly | Smooth, cancellable transitions are M4 scope |
| D21 | Click selection only on room floors; walls, slabs and roof block clicks | Prevents selecting rooms hidden behind walls |
| D22 | Own keyboard handler: arrows rotate/tilt, +/− zoom (not drei `keyEvents` pan) | drei drops its key listener when controls reconnect; rotating is more useful than panning |
| D23 | Playwright also runs Firefox and WebKit (desktop specs) | Cross-browser coverage; WebKit approximates Safari |
| D24 | Dollhouse lays floors side by side rather than stacking or exploding them | Every room visible at once; no floor hides another |
| D25 | Hotspots render as HTML buttons (drei `Html`) with raycast occlusion | Real, focusable buttons; hidden when a wall is in front |
| D26 | Test GLB generated from the same spec by a script, not hand-made in Blender | Reproducible; proves adapter parity with the generated house |
| D27 | GLB test page at `/[locale]/model-test` (noindex, unlinked) | Exercises the GLB adapter without presenting a second listing |
| D28 | Toolbar, floor plan and room list render before the 3D loads | Stable layout (no shift), and they still work if 3D fails |
| D29 | `jiti` pinned as a dev dependency | Lets the GLB scripts reuse the TypeScript spec and layout code |
| D30 | Walkthrough is its own page, not a viewer mode | Full-size view and simple touch handling; the orbit viewer stays unchanged |
| D31 | Walkthrough collision derived from spec walls, slabs, stairs and furniture | No second source of truth; any model with a spec can be walked |
| D32 | Stairs are a walkable slope with solid sides; the stairwell edge acts as a railing | Simple and predictable; no physics engine |
| D33 | Separate small walkthrough store (`createWalkStore`) | Walkthrough state (location, jumps, help) does not belong in the orbit viewer store |
| D34 | Drag grabs the scene; locked mouse looks the way it moves | Matches common 3D tour and first-person conventions |
| D35 | Brand name read from `common.siteName` everywhere (titles, OG, header, footer) | One place to change the brand |
| D36 | Brand yellow only as a fill with charcoal text | Yellow on ivory is 1.67:1, unreadable as text |
| D37 | Request form's success step is a real "Open WhatsApp" link the person taps, not an automatic redirect | No popup blocking, works without JavaScript, and nothing is sent until the person presses Send |
| D38 | One validation module for browser and server; server decides form type and agent | Same messages everywhere; the public action trusts nothing from the browser |
| D39 | Bookable dates computed in the browser (`useSyncExternalStore`), not in the static page | Static pages would freeze "tomorrow" at build time |
| D40 | Server action receives listing and language as hidden fields, not `.bind()` | Bound actions hang the server on no-JS submits (see known issues) |

## Pinned versions
next 16.4.6 · react / react-dom 19.3.0 · next-intl 4.16.2 · tailwindcss and @tailwindcss/turbopack 4.3.3 · typescript 6.0.3 · eslint 9.39.5 · eslint-config-next 16.4.6 · vitest 5.1.2 · @types/node 24.19.4 · @types/react 19.3.3 · @types/react-dom 19.3.0 · three 0.187.0 · @types/three 0.187.0 · @react-three/fiber 9.8.2 · @react-three/drei 10.7.9 · zustand 5.1.0 · @playwright/test 1.65.2 · jiti 2.7.0.
Note: npm latest for tailwindcss is 4.3.5; 4.3.3 was kept because it is what the Next 16 scaffold produced and the build was verified with it.

## Known issues / risks
- **Vitest default pools crash** here (Node 26.13 on Windows) with `Cannot read properties of undefined (reading 'config')`, also on Vitest 4.1.12 and for a trivial test. `vitest.config.mjs` uses `pool: "vmThreads"`, which works. Root cause not investigated; recheck on a different Node version or in CI.
- `AGENTS.md` was generated by the Next scaffold and is re-written by `next dev`; it tells agents to read the bundled docs in `node_modules/next/dist/docs/`. Kept.
- npm warns that some install scripts (`@swc/core`, `@parcel/watcher`) are not allow-listed; they are optional and not needed for build or tests.
- Photos and logo are placeholders. The agent's REN number and agency firm are not set yet (must be added before public launch).
- All placeholder photos use the same generic house outline, including the condominium.
- Share image is a plain brand card; replace with a real design later.
- Area and city names in sample data are not translated (proper nouns).
- three 0.187 logs a deprecation warning (`THREE.Clock`) from inside R3F 9.8; harmless until R3F updates.
- The upper-floor stairwell has no railing; neighbouring terrace houses are not modelled.
- Walkthrough: the camera can briefly clip into a wall corner when turning right next to it (body radius 0.25 m, near plane 5 cm).
- Fixed after cross-browser testing: Safari did not return focus to the photo after closing the lightbox (Safari does not focus buttons on click); the gallery now returns focus explicitly.
- drei 10.7 `OrbitControls` `keyEvents` prop does not attach keyboard listeners; not used.
- three.js's GLTF loader names meshes inside multi-material nodes after the node (`FLOOR_1_WALLS_1`); the GLB adapter indexes only the outermost node of each name.
- **Next 16.4.6 / React 19.3: a server action passed through `.bind()` hangs the server when its form is submitted without JavaScript** (the Node process loops and grows to ~2 GB; every later request times out). Unbound actions are fine. The request form therefore sends the listing and language as hidden fields. Never bind server actions in this project until this is fixed upstream; the no-JS browser test would catch a regression. Not yet reported upstream.
- The M4 test "camera transitions › move smoothly to the preset and end exactly on it" occasionally fails under full parallel load (seen on WebKit and Firefox, 2026-12-04/05); it passes when rerun alone. Timing-sensitive test, not a product bug as far as seen.
- `NEXT_PUBLIC_SITE_URL` must be set in production: the listing link inside WhatsApp messages and the share link use it (default `http://localhost:3000`).
- The floor plan's short labels cut long room names to their first word on narrow rooms (e.g. "Common", "Upper").

## Decisions from the 2026-12-04 interview
- Brand: UmarAhsan Legacy Hartanah as the site brand, Ruang360 as the 3D feature name; text wordmark; calm palette plus brand yellow accent with charcoal text.
- M6 delivery: WhatsApp link (`wa.me/60175821684?text=…`) after server-side validation. The form asks for name, up to 3 viewing slots (date + morning 9–12 / afternoon 12–5 / evening 5–8, from tomorrow to 30 days ahead, no excluded days yet), optional message and consent. No phone or email field: WhatsApp gives the agent the sender's number. No honeypot or rate limit in M6 (nothing is sent by our server); revisit in M7 when requests are stored.
- Properties in pre-registration show "Register interest" instead of "Request viewing" (same form, no time slots).
- Next real listings: Kedah 855 project (Bandar Seri Astana, Sungai Petani; terrace and cluster single-storey houses) as two listings with the new page design, **only after the developer gives written permission** (its sales kit is marked "for internal use only"). Until then that work stays local and uncommitted. Affordable-housing eligibility is shown as information only; the form never asks about income.
- Design direction for the new property pages (ideas from two reference videos, not copied): serif/italic editorial headings, full-screen room-by-room story with a mini floor plan, sticky price and booking card, floating "Ruang360" 3D button, facts row and room cards. Cinematic scroll intro and time-of-day dial wait for real renders. Images: developer renders, later real photos; no AI images.
- Local folders `detail agent/`, `details property/` and `video reference/` are excluded from git (`.git/info/exclude`) and must never be committed.

### Left after the rebrand review (Codex, 2026-12-04)
- ~~Property pages share the site's generic Open Graph title and description~~ fixed in M6.
- With `NEXT_PUBLIC_DISABLE_3D=true`, Home and About still mention Ruang360 3D viewing (the flag is an emergency switch; acceptable for now).

## Open questions for the user
1. Developer's written permission for the Kedah 855 material, and its official marketing name.
2. Agent's REN number and registered agency firm (before public launch).
3. Agent's real viewing hours and days off (defaults above until then).

## Verification run for M6
| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` | 108/108 pass (includes the server action called directly for every listing status) |
| `npm run test:e2e` | 156/156 pass (Chrome desktop, 375px touch, Firefox, WebKit), fresh production build. An earlier run had one failure in the M4 camera-transition test on Firefox (timing; see known issues) |
| No JavaScript | form errors and WhatsApp link returned by the server (automated test, all three engines) |
| Visual | error and success states at 375px (BM) and 1280px (EN); no sideways scroll |

### Not tested in M6 (be aware)
- Opening the WhatsApp link on a real phone and in WhatsApp Desktop/Web, and how WhatsApp shows the line breaks and emoji. The link format follows WhatsApp's documented `wa.me/<number>?text=` form.
- The "Register interest" form in a browser: no listing uses `pre-registration` yet (covered by unit tests; Kedah 855 will be the first).
- The Web Share sheet on a real phone (automated tests replace `navigator.share`).
- The privacy notice has not been checked by a lawyer; it is marked as a draft.

## Next recommended action
Approve M6. Then, when the developer's written permission arrives, the Kedah 855 listings with the new page design; otherwise M7 (agent dashboard).
