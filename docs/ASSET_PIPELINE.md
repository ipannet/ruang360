# Asset Pipeline

How 3D and image assets get into Ruang360. Applies from M3 (procedural) and M4 (GLB adapter).

## 1. Honesty rules
- Procedural and demo models are **illustrative**. Mark `isSample: true`.
- A GLB may be labelled as representing a real property only if it was modelled from verified plans or survey data, and the source is recorded in the property record.
- Measurements shown publicly need `verified: true` plus `source`; otherwise they display as "Indicative".

## 2. Model requirements (GLB / glTF 2.0)
| Item | Target |
|---|---|
| Format | `.glb` (binary glTF 2.0) |
| Units / orientation | Metres, Y-up, -Z forward, origin at ground-level centre of the footprint |
| Scale | Applied (no un-applied object scale in Blender) |
| Triangle budget | ≤ 150k total (mobile target ≤ 80k) |
| Draw calls | Merge by material where possible |
| Textures | ≤ 2048px (mobile-friendly ≤ 1024px), KTX2/WebP where supported; power-of-two |
| Materials | PBR metal-rough; few shared materials; no unsupported shader nodes |
| Compression | Draco or meshopt geometry compression; file size target ≤ 8 MB, hard limit 15 MB |
| Lights/cameras | Not embedded; the viewer provides them |

## 3. Node naming convention (maps to `PropertyModelSpec`)
Names are uppercase with underscores; ids match the spec.
```
ROOF                       toggled by the roof control
FLOOR_<n>_SLAB             floor slab for level n (0 = ground)
FLOOR_<n>_WALLS            walls for level n (toggle "hide walls")
FLOOR_<n>_CEILING          ceiling for level n
FLOOR_<n>_FURNITURE        furniture group
EXTERIOR_SHELL             facade, fences, landscaping
ROOM_<roomId>              invisible or low-poly proxy mesh used for selection raycasts
STAIRS_<n>                 stairs between levels
```
Spec `groups` and `rooms[].id` reference these names. Unmatched names are logged in development and reported by the validator.

## 4. Blender export checklist
1. Apply all transforms (Ctrl+A), set units to metres.
2. Remove hidden/unused objects, cameras, lights.
3. Name objects per section 3.
4. Join meshes sharing a material inside each group.
5. Export glTF 2.0 → GLB, +Y up, apply modifiers, include only visible/selected, materials exported.
6. Optimize: `gltf-transform optimize` (or gltfpack) for meshopt/Draco and texture compression.
7. Record triangle count, size, and source in the property record.

## 5. Validation (scripted in M4: `npm run model:validate -- <file.glb> <specId>`)
- Check the GLB opens in the viewer without console errors.
- Every `groups` id and `rooms[].id` resolves to a node. _(Scripted: `FLOOR_n_SLAB`, `FLOOR_n_WALLS` per floor, `ROOM_<id>` per room, `ROOF` when the spec has a roof.)_
- Bounding box matches the spec's floor definitions within tolerance.
- File size and triangle budgets respected. _(Scripted.)_
- Test on a mid-range Android phone for frame rate and memory.

## 6. Images
- Photos: JPEG/WebP/AVIF through `next/image`, widths 640–2400px, originals kept outside the repo.
- Alt text mandatory. Credit and licence recorded for stock imagery.
- Floor plans: SVG or PNG, one per floor, id matches `floorPlans[].floorId`.
- Poster for the viewer: static render at 1600×1000, used while loading and as fallback.
- Placeholder images are labelled as placeholders.

## 7. Hosting
Early: `public/models`. Later: Supabase Storage or Vercel Blob with immutable, content-hashed URLs and long cache headers.

## 8. Procedural assets
Generated in code from the spec (M3); shared materials, merged geometry, instanced repeated parts (windows, chairs). No external model downloads; any third-party asset must have a recorded licence.
