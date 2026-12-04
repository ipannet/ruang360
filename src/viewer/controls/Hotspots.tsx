"use client";

import { useLocale } from "next-intl";
import { Html } from "@react-three/drei";
import type { LocaleCode } from "@/data/types";
import type { PropertyModelSpec } from "../spec/types";
import type { Visibility } from "../spec/visibility";
import { useViewer } from "../store/ViewerContext";

/**
 * Hotspot buttons placed in 3D. drei's Html renders them in a separate React
 * root, so they receive plain props only (no context hooks inside).
 * They hide when a wall or floor is in front of them, and on hidden floors.
 */
export function Hotspots({ spec, visibility }: { spec: PropertyModelSpec; visibility: Visibility }) {
  const locale = useLocale() as LocaleCode;
  const active = useViewer((s) => s.activeHotspotId);
  const openHotspot = useViewer((s) => s.openHotspot);
  if (!visibility.hotspots) return null;
  const floorOf = new Map(spec.rooms.map((r) => [r.id, r.floorId]));

  return (
    <>
      {spec.hotspots.map((h) => {
        const floorId = floorOf.get(h.roomId)!;
        if (!visibility.floors[floorId]) return null;
        const [ox, oy, oz] = visibility.offsets[floorId];
        const pressed = active === h.id;
        return (
          <Html key={h.id} position={[h.position[0] + ox, h.position[1] + oy, h.position[2] + oz]} center occlude zIndexRange={[30, 0]}>
            <button
              type="button"
              aria-label={h.title[locale]}
              aria-pressed={pressed}
              data-hotspot={h.id}
              onClick={() => openHotspot(pressed ? null : h.id)}
              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 border-paper font-heading text-lg font-bold shadow-md transition-colors duration-200 ${
                pressed ? "bg-charcoal text-paper" : "bg-forest text-paper hover:bg-forest-hover"
              }`}
            >
              <span aria-hidden="true">i</span>
            </button>
          </Html>
        );
      })}
    </>
  );
}

/** Floor names floating in the dollhouse view, so side-by-side floors are not confused. */
export function DollhouseLabels({ spec, visibility }: { spec: PropertyModelSpec; visibility: Visibility }) {
  const locale = useLocale() as LocaleCode;
  const mode = useViewer((s) => s.mode);
  if (mode !== "dollhouse") return null;
  const { x, z, w } = spec.footprint;
  return (
    <>
      {spec.floors.map((f) => {
        const [ox, oy, oz] = visibility.offsets[f.id];
        return (
          <Html key={f.id} position={[x + w / 2 + ox, f.elevation + oy + 0.2, z - 1.2 + oz]} center zIndexRange={[30, 0]}>
            <span className="pointer-events-none whitespace-nowrap rounded-control bg-paper px-2 py-1 text-xs font-semibold uppercase tracking-wide text-charcoal shadow-sm">
              {f.label[locale]}
            </span>
          </Html>
        );
      })}
    </>
  );
}
