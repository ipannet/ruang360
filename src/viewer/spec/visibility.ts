import type { PropertyModelSpec, Vec3, ViewerMode } from "./types";

export type { ViewerMode } from "./types";
export const ALL_FLOORS = "all";

/** Gap between floors when the dollhouse view lays them side by side, in metres. */
export const DOLLHOUSE_GAP = 3;
/** Height walls are cut to in cut-away view, in metres above each floor. */
export const WALL_CUT_HEIGHT = 1.0;

export type VisibilityInput = {
  mode: ViewerMode;
  /** A floor id, or "all". */
  activeFloorId: string;
  roofVisible: boolean;
  wallsCut: boolean;
};

export type Visibility = {
  floors: Record<string, boolean>;
  /** Where each floor is drawn, added to its model position (non-zero only in dollhouse view). */
  offsets: Record<string, Vec3>;
  roof: boolean;
  /** False when the roof cannot be shown (a lower floor is selected, or dollhouse view). */
  roofAvailable: boolean;
  wallsCut: boolean;
  /** Hotspots are shown inside the house only, not in the exterior view. */
  hotspots: boolean;
};

/** First-person walkthrough: the whole house as built, every floor, walls full height, roof on. */
export function walkthroughVisibility(spec: PropertyModelSpec): Visibility {
  const floors: Record<string, boolean> = {};
  const offsets: Record<string, Vec3> = {};
  for (const f of spec.floors) {
    floors[f.id] = true;
    offsets[f.id] = [0, 0, 0];
  }
  return { floors, offsets, roof: Boolean(spec.roof), roofAvailable: Boolean(spec.roof), wallsCut: false, hotspots: false };
}

/**
 * Derives what is drawn from viewer state.
 * - Interior/exterior: a selected floor shows itself and the floors below; the roof
 *   shows only with the top floor.
 * - Dollhouse: no roof, every floor laid out side by side so none hides another.
 */
export function computeVisibility(spec: PropertyModelSpec, s: VisibilityInput): Visibility {
  const dollhouse = s.mode === "dollhouse";
  const active = dollhouse ? undefined : spec.floors.find((f) => f.id === s.activeFloorId);
  const topLevel = Math.max(...spec.floors.map((f) => f.level));
  const floors: Record<string, boolean> = {};
  const offsets: Record<string, Vec3> = {};
  for (const f of spec.floors) {
    floors[f.id] = !active || f.level <= active.level;
    // Seen from the front, -x is screen-right, so upper floors go towards -x to read ground → upper, left to right.
    offsets[f.id] = dollhouse ? [0 - f.level * (spec.footprint.w + DOLLHOUSE_GAP), 0 - f.elevation, 0] : [0, 0, 0];
  }
  const roofAvailable = !dollhouse && Boolean(spec.roof) && (!active || active.level === topLevel);
  return {
    floors,
    offsets,
    roof: roofAvailable && s.roofVisible,
    roofAvailable,
    wallsCut: s.wallsCut,
    hotspots: s.mode !== "exterior",
  };
}
