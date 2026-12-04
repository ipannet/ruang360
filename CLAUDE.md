# Ruang360 — Claude Instructions

Interactive 3D real estate site for Malaysian property agent UmarAhsan (brand **UmarAhsan Legacy Hartanah**; **Ruang360** is the 3D feature name). Status: **M1–M5 and rebrand approved. M6 done (WhatsApp buttons only, no forms), pending approval.** The site exists to let clients see homes in 3D; viewings are arranged in WhatsApp. Decisions from 2026-12-04 are in PROGRESS.md. Git remote: `origin` = github.com/ipannet/ruang360 (branch `main`). A local `post-commit` hook pushes every commit on `main` automatically.
Work one milestone at a time and wait for user approval before starting the next.

## Docs (read the relevant one before working)
- [docs/PROJECT_REQUIREMENTS.md](docs/PROJECT_REQUIREMENTS.md) — scope, MVP, challenges
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — app, folders, 3D engine, data model
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — tokens, type, components, motion
- [docs/ROADMAP.md](docs/ROADMAP.md) — M1–M8 with acceptance criteria
- [docs/PROGRESS.md](docs/PROGRESS.md) — done, pending, decisions, issues, next action
- [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md) — GLB/Blender rules

## Stack
Next.js 16 (App Router), React 19.3, TypeScript 6.0.3 (not 7: typescript-eslint limit), Tailwind 4, next-intl (EN + BM at `/en`, `/ms`), vitest. 3D (M3): three, @react-three/fiber, drei, zustand; viewer code in `src/viewer/`, model specs in `src/data/specs/`. Later: Supabase (M6/M7), Vercel (M8). Pinned versions: see PROGRESS.md.
Next.js has breaking changes vs older versions: read `node_modules/next/dist/docs/` (see AGENTS.md) before using Next APIs.

## Commands
`npm run dev` · `npm run lint` · `npm run typecheck` · `npm test` (unit) · `npm run test:e2e` (Playwright; builds, starts on port 3100; Chrome + 375px touch + Firefox + WebKit; first run `npx playwright install firefox webkit`) · `npm run build` · `node scripts/contrast.mjs` · `npm run model:test-glb` (rebuild test GLB) · `npm run model:validate -- <file.glb> <specId>`
All user-facing text goes in `messages/en.json` and `messages/ms.json` (keys must match; a test enforces it).

## Hard rules
- Sample data and the procedural house are **illustrative**: always show a visible "Sample / illustrative" label. Never present them, or any unverified measurement, as a real property.
- No loan approval, no financial documents, no unnecessary personal data. No claims about loan eligibility.
- Every interactive control must do a real thing (map to a store action). No decorative buttons.
- Keep room metadata, cameras, floors and hotspots in data (`PropertyModelSpec`), separate from rendering code.
- Property info must stay fully usable without the 3D viewer (gallery fallback).
- No secrets in the repo; use env vars.
- Never pass a server action through `.bind()`: in Next 16.4.6 a bound action submitted without JavaScript hangs the server. Use hidden fields and re-check them on the server.
- Never commit the local folders `detail agent/`, `details property/`, `video reference/` (excluded in `.git/info/exclude`). Kedah 855 material is "for internal use only" until the developer gives written permission.
- Design: palette and fonts from DESIGN_SYSTEM.md; no gradients, neon, glassmorphism or decorative motion.
- Do not touch unrelated files. Inspect the structure before changing it.
- Before marking a milestone done: run lint, typecheck, tests and build; report anything that could not be tested; update PROGRESS.md.
