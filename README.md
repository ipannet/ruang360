# Ruang360

Website of **UmarAhsan Legacy Hartanah**, a property agent in Malaysia. **Ruang360** is the name of its 3D viewing feature (and of this repository). Customers can explore a property in 3D, understand its layout, and request a physical viewing.

**Status:** M1 (planning), M2 (core website, English and Bahasa Malaysia) M3 (interactive 3D viewer with an illustrative sample terrace house) M4 (dollhouse, cut-away walls, hotspots, floor plan, guided tour, GLB loader) and M5 (first-person walkthrough at `/[locale]/properties/[slug]/walkthrough`; add `?fps` to show the frame rate) complete, plus the rebrand to UmarAhsan Legacy Hartanah. `npm run model:validate -- <file.glb> <specId>` checks a GLB against ASSET_PIPELINE. Set `NEXT_PUBLIC_DISABLE_3D=true` to turn the viewer off.

## Focus
1. Property advertisement and discovery.
2. Interactive property visualization and virtual viewing.

Loan assessment and financial document collection are intentionally **out of scope**.

## Planned stack
Next.js, TypeScript, Tailwind CSS, Three.js, React Three Fiber, Drei, Motion, Zustand, Supabase (later), Vercel.

## Sample data notice
The first property and its 3D house are a **sample / illustrative demonstration**, not a real property. Measurements shown for it are not verified.

## Documentation
| File | Purpose |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Short rules for the AI assistant |
| [docs/PROJECT_REQUIREMENTS.md](docs/PROJECT_REQUIREMENTS.md) | Requirements, MVP, challenges |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture, folders, 3D engine, data |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Visual design system |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones and acceptance criteria |
| [docs/PROGRESS.md](docs/PROGRESS.md) | Progress log and next action |
| [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md) | 3D asset pipeline |

## Getting started
```bash
npm install
npm run dev        # http://localhost:3000  (redirects to /en)
npm run lint && npm run typecheck && npm test && npm run build
npm run test:e2e   # browser tests: Chrome (installed) + Firefox + WebKit; first run: npx playwright install firefox webkit
```
Requires Node 20.9 or newer (developed on Node 26). Pages: `/en` and `/ms` for Home, Properties, property details, About & contact.

Agent contact details are real and live in `src/data/agent.ts` (REN number and agency still to be added). Property photos are placeholders; edit `src/data/sample-properties.ts`.
