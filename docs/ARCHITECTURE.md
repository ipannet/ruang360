# Architecture

## 1. Overview
A Next.js App Router application. Pages are server-rendered with all property information present in HTML (SEO, no-3D access). The 3D viewer is a client-only, lazy-loaded island that consumes data and never owns it.

```
Browser
 ├─ Server-rendered pages (listing, details, about)  ← data from src/data (M2) → Supabase (M7)
 └─ Viewer island (client, lazy)
      ├─ Viewer shell  (Canvas, controls, camera rig, hotspots, loading/error/fallback)
      ├─ Model adapter (ProceduralHouse | GlbModel)
      ├─ PropertyModelSpec (pure data)
      └─ viewerStore (zustand)  ⇄  UI controls / floor plan / room list
```

## 2. Folder structure
```
Ruang360/
├─ CLAUDE.md  README.md
├─ docs/
├─ public/
│  ├─ models/            GLB assets (Draco/meshopt compressed)
│  └─ images/            photos, floor plans, posters
├─ src/
│  ├─ app/
│  │  ├─ [locale]/  (en | ms; M2 built: page, properties, properties/[slug], about, not-found, error)
│  │  │  ├─ page.tsx                        Home
│  │  │  ├─ properties/page.tsx             Listing
│  │  │  ├─ properties/[slug]/page.tsx      Details (3D hero)
│  │  │  ├─ properties/[slug]/walkthrough/  M5
│  │  │  ├─ viewing-request/                M6
│  │  │  └─ about/                          About & contact
│  │  ├─ [locale]/(agent)/dashboard/  properties-admin/   M7 (auth-gated)
│  │  ├─ [locale]/layout.tsx (html, fonts, i18n provider)  globals.css
│  ├─ i18n/              routing, request, navigation (next-intl)    src/proxy.ts redirects / to a locale
│  │                     messages live in messages/{en,ms}.json (built in M2)
│  ├─ components/
│  │  ├─ ui/             Button, Badge, Field, Tabs, Dialog (design-system primitives)
│  │  ├─ layout/         Header, Footer, Container
│  │  └─ property/       PropertyCard, Filters, Gallery, FactGrid, SampleBadge
│  ├─ viewer/
│  │  ├─ spec/           PropertyModelSpec types + validators
│  │  ├─ adapters/       ModelAdapter interface, ProceduralAdapter, GlbAdapter
│  │  ├─ procedural/     terrace-house generator + parts (wall, slab, stairs, furniture)
│  │  ├─ camera/         CameraRig, presets, transitions
│  │  ├─ controls/       ViewerToolbar, FloorSwitcher, RoomList, FloorPlan, Hotspot
│  │  ├─ store/          viewerStore.ts
│  │  ├─ Viewer.tsx      shell (client)
│  │  ├─ ViewerLoader.tsx  next/dynamic wrapper + fallback
│  │  └─ capabilities.ts WebGL/device tier detection
│  ├─ data/
│  │  ├─ types.ts        Property and related types
│  │  └─ sample-properties.ts   clearly labelled sample data
│  └─ lib/               format (MYR), slug, filters, env
└─ tests/                unit (vitest) and e2e (Playwright, M8)
```

## 2b. Internationalisation (M2)
next-intl with routes `/en` and `/ms` (default `en`, prefix always). Property text is stored as `{ en, ms }` (`L10n` type). A test checks both message files have identical keys. Only client-used namespaces are sent to the browser.

## 3. Rendering strategy
- Details page server-renders everything except the viewer. `ViewerLoader` uses `next/dynamic(..., { ssr:false })` and shows a poster image with a loading indicator.
- Canvas uses `frameloop="demand"`: render only on interaction, animation or state change (`invalidate()`).
- Adaptive quality: `capabilities.ts` classifies device tier (low/mid/high) → DPR cap, shadows on/off, antialias, furniture detail. R3F `PerformanceMonitor` can lower DPR at runtime.
- Failure path: no WebGL, init error, or `webglcontextlost` → error boundary renders `Gallery` with a clear message and retry.

## 4. 3D engine: model-agnostic design
_Built in M3. As implemented: walls are explicit `WallDef`s with openings (not inferred from rooms); each floor has `slabs` and a `cameraPresetId`; furniture and stairs are data; `defaultPresets` name the exterior and interior home views. The store is created per viewer (`createViewerStore(spec)`) and read through `ViewerProvider`/`useViewer`. `computeVisibility` derives what is drawn (a selected floor shows itself and the floors below; the roof shows only with the top floor). M4 added `hotspots`, `tours` and a `dollhouse` default preset to the spec; `computeVisibility` also returns per-floor `offsets` (dollhouse lays floors side by side), `wallsCut` and whether hotspots show. `ViewerLoader` owns the store and renders toolbar, tour controls, floor plan and room list immediately; only the 3D scene (`Viewer.tsx`) is lazy-loaded. `GlbAdapter` maps ASSET_PIPELINE node names via `adapters/glbScene.ts`. M5 added `walkable` (start, eye height, radius, step) and the walkthrough page: `src/viewer/walk/` holds the pure collision maths (`world.ts`: surfaces from slabs, stairs as slopes, blockers from wall pieces and furniture), input handling, the first-person rig, a joystick and a small `createWalkStore`. Lights, ground and adapters are shared through `HouseScene.tsx`._
Principle: **the shell depends on data and an adapter interface, not on any specific model.**

### PropertyModelSpec (pure data, no rendering code)
```ts
type PropertyModelSpec = {
  id: string
  units: 'm'
  source: 'procedural' | 'glb'
  modelUrl?: string                 // glb only
  floors: FloorDef[]                // id, level, label, elevation, height
  rooms: RoomDef[]                  // id, floorId, label, type, bounds (x,z,w,d), area?: {value, verified}, cameraPresetId
  groups: VisibilityGroups          // roof, perFloor walls/ceilings, exteriorShell → node/part ids
  cameraPresets: CameraPreset[]     // exterior, dollhouse, floor-N, room-X: position, target, fov
  hotspots: HotspotDef[]            // id, roomId, position, title, body
  tours?: TourDef[]                 // ordered presetIds + dwell + caption
  walkable?: WalkableDef            // M5: start point, eye height, radius, step; obstacles come from walls/furniture/stairs
}
```
The data lives in `src/data` (or later Supabase JSON). The same spec drives toolbar, room list, floor plan and hotspots.

### ModelAdapter interface
```ts
interface ModelAdapter {
  Component: React.ComponentType<{ spec: PropertyModelSpec; state: ViewerVisibility }>
  // resolves spec group ids to scene objects and applies visibility
}
```
- **ProceduralAdapter:** builds geometry from the spec (rooms → floor slabs, walls, openings, stairs, furniture presets). Merged and instanced geometry, shared materials.
- **GlbAdapter:** loads `modelUrl` with `useGLTF` (Draco/meshopt), maps named nodes (`ROOF`, `FLOOR_0_WALLS`, `ROOM_*` …per ASSET_PIPELINE) to spec groups.
- Adding a new real property = new spec + (optional) GLB. No viewer-shell change.

### Viewer shell responsibilities
Canvas and lights, `CameraRig` (smooth transitions between presets using damped interpolation and `invalidate()`), OrbitControls limits per mode, hotspot rendering (Drei `Html`/billboards), raycast room selection, toolbar bindings, loading/error/fallback.

### viewerStore (zustand — viewer state only)
```ts
{ mode: 'exterior'|'interior'|'dollhouse'|'walkthrough',
  activeFloorId: string|'all', roofVisible: boolean, wallsVisible: boolean,
  selectedRoomId?: string, activeHotspotId?: string,
  cameraPresetId: string, tour?: {id, step}, quality: 'low'|'mid'|'high' }
// actions: setMode, selectFloor, toggleRoof, toggleWalls, selectRoom, goToPreset, resetCamera, startTour, stopTour
```
Every UI control calls exactly one action; no control exists without one.

## 5. Data model
```ts
type Property = {
  id: string; slug: string; name: string
  isSample: boolean                          // forces "Sample / illustrative" badge
  location: { area: string; city: string; state: string; postcode?: string; lat?: number; lng?: number }
  priceMYR: number
  type: 'terrace' | 'semi-detached' | 'detached' | 'condominium' | 'townhouse' | 'other'
  tenure?: 'freehold' | 'leasehold'
  landArea?: Measured                        // sq ft
  builtUpArea?: Measured
  bedrooms: number; bathrooms: number; floors: number
  description: string
  photos: { src: string; alt: string; caption?: string }[]
  floorPlans: { floorId: string; label: string; src?: string }[]
  modelUrl?: string                          // GLB; absent → procedural spec or none
  modelSpecId?: string                       // links to PropertyModelSpec
  rooms: RoomInfo[]                          // display info, linked to spec by room id
  amenities: { name: string; category: string; distanceKm?: number; verified: boolean }[]
  availability: 'available' | 'under-offer' | 'sold' | 'rented'
  agent: { name: string; phone?: string; whatsapp?: string; email?: string; agencyName?: string; renNumber?: string }
}
type Measured = { value: number; unit: 'sqft' | 'sqm'; verified: boolean; source?: string }
```
Rules: unverified measurements render with an "Indicative" label; sample properties always show the sample badge; amenity distances need `verified`.

## 6. State and data flow
- Server data: static typed module in M2–M6, Supabase in M7 (`lib/data` abstraction so pages don't change).
- Client state: only the viewer (zustand). Forms use local state and server actions (M6).
- URL state: listing filters in search params (shareable).

## 7. Backend (later)
Supabase: `properties`, `property_media`, `viewing_requests`, `agents`; Row Level Security with public read of published properties; agent auth for dashboard; storage for photos and GLBs. Env vars only; service key never in client code.

## 8. Security and privacy
Viewing request collects name, phone/email, preferred date, optional message, and consent. No IC number, income, or financial documents. Honeypot and rate limiting, server-side validation, no secrets in the repo.

## 9. Testing approach
Vitest for data validators, spec integrity (rooms ↔ floors ↔ presets exist), filters, formatters, store actions. Playwright smoke and manual device checklist for the 3D viewer. See ROADMAP M8.
