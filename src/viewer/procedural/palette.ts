import type { MaterialKey } from "./layout";

/**
 * Scene colours, taken from the design system palette (DESIGN_SYSTEM.md).
 * A few are tints or shades of palette colours for flat-shaded materials.
 */
export const SCENE_COLORS: Record<MaterialKey | "roof" | "ground" | "background", string> = {
  background: "#f5f4ef", // ivory
  ground: "#dde2d8", // light sage tint
  wall: "#fbfaf6", // paper
  slab: "#d5c7ae", // sand
  glass: "#a8b5a2", // sage, transparent
  stair: "#bfae90", // sand shade
  fabric: "#a8b5a2", // sage
  wood: "#b59f7e", // sand shade
  fixture: "#ffffff",
  appliance: "#263d35", // charcoal
  bedding: "#f5f4ef", // ivory
  roof: "#29483f", // forest
};

export const ROOM_COLORS = {
  base: "#d5c7ae", // sand: same as the slab
  hover: "#c5cdbf", // sage tint
  selected: "#7c9384", // sage shade, distinct from the sand floors
};
