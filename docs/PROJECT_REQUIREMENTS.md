# Project Requirements

## 1. Purpose
Help customers understand and experience a property remotely before a physical viewing, and help the agent share properties and reduce repeated explanations.

Agent workflow today: ad search → enquiry form → agent contact → Q&A → financial info for loan check → viewing invite. The site (brand UmarAhsan Legacy Hartanah; Ruang360 is its 3D feature) covers **advertisement/discovery** and **interactive visualization/virtual viewing**, and ends in a viewing request.

## 2. Objectives
- Better property discovery.
- 3D interaction with houses; clear room layouts and spatial arrangement.
- Fewer repetitive explanations.
- Easy sharing of individual properties (stable URL per slug).
- Encourage contact and viewing requests.
- Support many real properties later.

## 3. Pages
Home · Property listing · Property details · 3D viewer · Virtual walkthrough · Viewing request · About & contact · Agent dashboard · Property management.

## 4. Scope

### MVP (M2–M3 target)
- Home, listing (filter and sort), details, about/contact.
- One **sample** property with a procedural double-storey terrace house.
- Viewer: orbit/zoom/pan, roof toggle, floor select, room select, exterior/interior, reset camera, touch controls.
- Photo-gallery fallback; all property information usable without 3D.

### Later (by milestone)
- M4: dollhouse, wall toggle, hotspots, smooth camera transitions, interactive floor plan, guided tours, GLB adapter.
- M5: first-person walkthrough.
- M6: viewing request, sharing, minimal contact capture.
- M7: agent dashboard and property management (Supabase).
- M8: testing, optimization, deployment.

### Optional future
Day/night, empty/furnished, exploded floors, furniture customization, comparison, VR.

### Out of scope
Loan approval or eligibility assessment, any financial document or sensitive financial data collection, payments, native apps.

## 5. Property data (summary)
ID, slug, name, location, price (MYR), type, land area, built-up area, bedrooms, bathrooms, floors, description, photos, floor plans, 3D model URL, rooms, nearby amenities, availability, agent contact. Full type in [ARCHITECTURE.md](ARCHITECTURE.md#data-model). Sample data is always labelled.

## 6. Non-functional requirements
- **Performance:** lazy-load 3D, loading indicators, adaptive quality, render on demand, optimized assets.
- **Resilience:** meaningful error states; gallery fallback when WebGL is unavailable or the context is lost.
- **Accessibility:** WCAG 2.2 AA targets for contrast, keyboard use, focus, reduced motion.
- **Responsive:** phone, tablet, desktop.
- **Privacy:** collect the minimum personal data (Malaysia PDPA aware); no secrets in the repo.
- **Honesty:** never present fictional models or unverified measurements as real.

## 7. Realistic technical challenges and limitations
| Challenge | Mitigation |
|---|---|
| 3D bundle size hurts first load | `next/dynamic` with `ssr:false`, load only on the details page, poster image while loading |
| Mobile GPU, memory and battery | Adaptive DPR, `frameloop="demand"`, shadows off on low tier, instancing and merged geometry, low-poly furniture |
| WebGL unsupported, blocked or context lost | Feature detection, error boundary, gallery fallback, retry control |
| Procedural house fidelity is limited | Label as illustrative; architecture lets real GLB replace it |
| Touch orbit vs page scroll | Constrained viewer region, `touch-action` handling, explicit "interact" affordance on mobile |
| GLB variability (naming, scale, materials) | Strict [ASSET_PIPELINE.md](ASSET_PIPELINE.md) naming, validation checklist |
| Walkthrough collision and mobile controls | Simple bounds/AABB collision from room data; virtual joystick; tested on real devices in M5/M8 |
| Real measurements and legal accuracy | `verified` flag and source for each measurement; unverified values show "Indicative" or are hidden |
| Testing WebGL in CI | Unit-test data and logic; Playwright smoke test (headless WebGL may be limited); manual device checks, reported honestly |
| Dependency churn (React/three/R3F peers) | Pin exact versions after M2 verification; R3F 9 requires React `>=19 <19.4` |

## 8. Open questions
- ~~Real agent name, branding, phone/WhatsApp, email.~~ Decided 2026-12-04: UmarAhsan Legacy Hartanah, agent UmarAhsan, phone/WhatsApp only. REN number and agency firm still to come.
- Real photos, copy and logo availability (no logo file; text wordmark for now).
- ~~Language~~: English plus Bahasa Malaysia (decided in M2).
- ~~Viewing-request delivery channel~~: WhatsApp link (decided 2026-12-04; see PROGRESS.md).
- TypeScript 7 vs 5.x choice (see PROGRESS.md decisions).
