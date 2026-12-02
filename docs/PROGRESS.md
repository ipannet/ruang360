# Progress

_Last updated: 2026-12-02_

## Current status
**M2 complete and polished (pending your approval). M3 not started.**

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

## Pending
- M3–M8 (see ROADMAP.md).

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
| D15 | three, R3F, drei, motion, zustand not installed yet | Nothing uses them until M3 |

## Pinned versions (M2)
next 16.4.6 · react / react-dom 19.3.0 · next-intl 4.16.2 · tailwindcss and @tailwindcss/turbopack 4.3.3 · typescript 6.0.3 · eslint 9.39.5 · eslint-config-next 16.4.6 · vitest 5.1.2 · @types/node 24.19.4 · @types/react 19.3.3 · @types/react-dom 19.3.0.
Note: npm latest for tailwindcss is 4.3.5; 4.3.3 was kept because it is what the Next 16 scaffold produced and the build was verified with it.

## Known issues / risks
- **Vitest default pools crash** here (Node 26.13 on Windows) with `Cannot read properties of undefined (reading 'config')`, also on Vitest 4.1.12 and for a trivial test. `vitest.config.mjs` uses `pool: "vmThreads"`, which works. Root cause not investigated; recheck on a different Node version or in CI.
- `AGENTS.md` was generated by the Next scaffold and is re-written by `next dev`; it tells agents to read the bundled docs in `node_modules/next/dist/docs/`. Kept.
- npm warns that some install scripts (`@swc/core`, `@parcel/watcher`) are not allow-listed; they are optional and not needed for build or tests.
- Agent details, photos and logo are placeholders.
- All placeholder photos use the same generic house outline, including the condominium.
- Share image is a plain brand card; replace with a real design later.
- Area and city names in sample data are not translated (proper nouns).

## Open questions for the user
1. Real agent name, agency, phone/WhatsApp, email, REN number.
2. Real photos/logo (until then labelled placeholders remain).
3. How viewing requests should reach you in M6 (email, WhatsApp link, dashboard inbox).

## Next recommended action
Review M2 (run `npm run dev`, open `/en` and `/ms`). If approved, start M3: PropertyModelSpec, viewer shell and the procedural terrace house.
