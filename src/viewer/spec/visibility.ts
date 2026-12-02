import type { PropertyModelSpec } from "./types";

export type ViewerMode = "exterior" | "interior";
export const ALL_FLOORS = "all";

export type VisibilityInput = {
  mode: ViewerMode;
  /** A floor id, or "all". */
  activeFloorId: string;
  roofVisible: boolean;
};

export type Visibility = {
  floors: Record<string, boolean>;
  roof: boolean;
  /** False when the roof cannot be shown (a lower floor is selected). */
  roofAvailable: boolean;
};

/**
 * Derives what is drawn from viewer state. A selected floor shows that floor
 * and everything below it; the roof only shows when the top floor is shown.
 */
export function computeVisibility(spec: PropertyModelSpec, s: VisibilityInput): Visibility {
  const active = spec.floors.find((f) => f.id === s.activeFloorId);
  const topLevel = Math.max(...spec.floors.map((f) => f.level));
  const floors: Record<string, boolean> = {};
  for (const f of spec.floors) floors[f.id] = !active || f.level <= active.level;
  const roofAvailable = Boolean(spec.roof) && (!active || active.level === topLevel);
  return { floors, roof: roofAvailable && s.roofVisible, roofAvailable };
}
