import type { FloorDef, FurnitureDef, OpeningDef, PropertyModelSpec, StairDef, Vec3, WallDef } from "../spec/types";
import { wallAxis, wallLength } from "../spec/validate";

/**
 * Pure layout maths for the procedural house: turns spec data into
 * axis-aligned boxes. No three.js here, so it is easy to test.
 */

export type MaterialKey = "wall" | "slab" | "glass" | "stair" | "fabric" | "wood" | "fixture" | "appliance" | "bedding";

export type Box = { center: Vec3; size: Vec3; material: MaterialKey };

/** A solid part of a wall, in wall-local coordinates: along the wall and up from the floor. */
export type WallPiece = { a0: number; a1: number; y0: number; y1: number };

export const SLAB_THICKNESS = 0.2;
const GLASS_THICKNESS = 0.02;

/** Splits a wall into solid pieces around its door and window openings. */
export function wallPieces(length: number, height: number, openings: OpeningDef[]): WallPiece[] {
  const pieces: WallPiece[] = [];
  let cursor = 0;
  for (const o of [...openings].sort((a, b) => a.at - b.at)) {
    const start = o.at - o.width / 2;
    const end = o.at + o.width / 2;
    if (start > cursor) pieces.push({ a0: cursor, a1: start, y0: 0, y1: height });
    if (o.sill > 0) pieces.push({ a0: start, a1: end, y0: 0, y1: o.sill });
    if (o.sill + o.height < height) pieces.push({ a0: start, a1: end, y0: o.sill + o.height, y1: height });
    cursor = end;
  }
  if (cursor < length) pieces.push({ a0: cursor, a1: length, y0: 0, y1: height });
  return pieces.filter((p) => p.a1 - p.a0 > 1e-6 && p.y1 - p.y0 > 1e-6);
}

/**
 * Converts a wall and its openings to world-space boxes (solid parts plus window glass).
 * With `cutHeight`, walls are cut down to that height (cut-away view) and glass is left out.
 */
export function wallBoxes(wall: WallDef, floor: FloorDef, cutHeight?: number): Box[] {
  const axis = wallAxis(wall);
  if (!axis) return [];
  const len = wallLength(wall);
  // Avoid coplanar faces where walls meet (visible flicker from above):
  // walls along x are extended over the corners, other walls stop a few
  // millimetres lower so their tops sit just inside the walls they touch.
  const extend = wall.exterior && axis === "x" ? wall.thickness / 2 : 0;
  const height = floor.wallHeight - (wall.exterior ? (axis === "x" ? 0 : 0.003) : 0.006);
  const sign = axis === "x" ? Math.sign(wall.to[0] - wall.from[0]) : Math.sign(wall.to[1] - wall.from[1]);
  const base = floor.elevation;

  const toWorld = (a0: number, a1: number, y0: number, y1: number, thickness: number, material: MaterialKey): Box => {
    const mid = (a0 + a1) / 2;
    const along = Math.abs(a1 - a0);
    const center: Vec3 =
      axis === "x"
        ? [wall.from[0] + sign * mid, base + (y0 + y1) / 2, wall.from[1]]
        : [wall.from[0], base + (y0 + y1) / 2, wall.from[1] + sign * mid];
    const size: Vec3 = axis === "x" ? [along, y1 - y0, thickness] : [thickness, y1 - y0, along];
    return { center, size, material };
  };

  const top = cutHeight === undefined ? height : Math.min(height, cutHeight - (floor.wallHeight - height));
  const boxes = wallPieces(len, height, wall.openings)
    .filter((p) => p.y0 < top)
    .map((p) => {
      const a0 = p.a0 === 0 ? -extend : p.a0;
      const a1 = Math.abs(p.a1 - len) < 1e-6 ? len + extend : p.a1;
      return toWorld(a0, a1, p.y0, Math.min(p.y1, top), wall.thickness, "wall");
    });
  if (cutHeight !== undefined) return boxes;
  for (const o of wall.openings) {
    if (o.kind !== "window") continue;
    boxes.push(toWorld(o.at - o.width / 2, o.at + o.width / 2, o.sill, o.sill + o.height, GLASS_THICKNESS, "glass"));
  }
  return boxes;
}

export function slabBoxes(floor: FloorDef): Box[] {
  return floor.slabs.map((s) => ({
    center: [s.x + s.w / 2, floor.elevation - SLAB_THICKNESS / 2, s.z + s.d / 2],
    size: [s.w, SLAB_THICKNESS, s.d],
    material: "slab",
  }));
}

/** Solid stepped blocks; the flight climbs towards +z. */
export function stairBoxes(stair: StairDef, floors: FloorDef[]): Box[] {
  const from = floors.find((f) => f.id === stair.fromFloorId);
  const to = floors.find((f) => f.id === stair.toFloorId);
  if (!from || !to) return [];
  const rise = (to.elevation - from.elevation) / stair.steps;
  const tread = stair.bounds.d / stair.steps;
  return Array.from({ length: stair.steps }, (_, i) => {
    const h = rise * (i + 1);
    return {
      center: [stair.bounds.x + stair.bounds.w / 2, from.elevation + h / 2, stair.bounds.z + tread * (i + 0.5)],
      size: [stair.bounds.w, h, tread],
      material: "stair",
    } satisfies Box;
  });
}

type Part = { at: Vec3; size: Vec3; material: MaterialKey };

/** Simple box parts per furniture kind, in local space (+z is the back). y is the bottom of the part. */
function furnitureParts(kind: FurnitureDef["kind"], [w, d, h]: Vec3): Part[] {
  switch (kind) {
    case "sofa":
      return [
        { at: [0, 0, -0.1], size: [w, h * 0.5, d - 0.2], material: "fabric" },
        { at: [0, 0, d / 2 - 0.1], size: [w, h, 0.2], material: "fabric" },
      ];
    case "dining-set": {
      const parts: Part[] = [{ at: [0, h - 0.05, 0], size: [w, 0.05, d], material: "wood" }];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        parts.push({ at: [sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08)], size: [0.06, h - 0.05, 0.06], material: "wood" });
        parts.push({ at: [sx * (w / 4), 0, sz * (d / 2 + 0.3)], size: [0.42, 0.45, 0.42], material: "fabric" });
        parts.push({ at: [sx * (w / 4), 0.45, sz * (d / 2 + 0.49)], size: [0.42, 0.45, 0.04], material: "fabric" });
      }
      return parts;
    }
    case "tv-unit":
      return [
        { at: [0, 0, 0], size: [w, h, d], material: "wood" },
        { at: [0, h + 0.1, 0], size: [w * 0.75, 0.6, 0.05], material: "appliance" },
      ];
    case "counter":
      return [
        { at: [0, 0, 0], size: [w, h - 0.04, d], material: "fixture" },
        { at: [0, h - 0.04, 0], size: [w, 0.04, d], material: "wood" },
      ];
    case "bed":
      return [
        { at: [0, 0, 0], size: [w, 0.3, d], material: "wood" },
        { at: [0, 0.3, -0.05], size: [w - 0.06, 0.2, d - 0.12], material: "bedding" },
        { at: [0, 0, d / 2 - 0.04], size: [w, 1.0, 0.08], material: "wood" },
      ];
    case "toilet":
      return [
        { at: [0, 0, d / 2 - 0.1], size: [w, h, 0.2], material: "fixture" },
        { at: [0, 0, -0.1], size: [w * 0.85, 0.4, d - 0.2], material: "fixture" },
      ];
    case "coffee-table":
    case "wardrobe":
      return [{ at: [0, 0, 0], size: [w, h, d], material: "wood" }];
    case "fridge":
      return [{ at: [0, 0, 0], size: [w, h, d], material: "appliance" }];
    case "vanity":
    case "shower":
    case "washer":
      return [{ at: [0, 0, 0], size: [w, h, d], material: "fixture" }];
  }
}

export function furnitureBoxes(item: FurnitureDef, elevation: number): Box[] {
  const q = item.quarterTurns ?? 0;
  const angle = (q * Math.PI) / 2;
  const cos = Math.round(Math.cos(angle));
  const sin = Math.round(Math.sin(angle));
  return furnitureParts(item.kind, item.size).map(({ at, size, material }) => {
    // Rotation about the vertical axis, same convention as three.js rotation.y.
    const x = at[0] * cos + at[2] * sin;
    const z = -at[0] * sin + at[2] * cos;
    const rotated: Vec3 = q % 2 === 0 ? size : [size[2], size[1], size[0]];
    return {
      center: [item.position[0] + x, elevation + at[1] + size[1] / 2, item.position[1] + z],
      size: rotated,
      material,
    };
  });
}

/** All static boxes on one floor, grouped by material. `wallCut` cuts walls down to that height. */
export function floorBoxes(spec: PropertyModelSpec, floorId: string, wallCut?: number): Partial<Record<MaterialKey, Box[]>> {
  const floor = spec.floors.find((f) => f.id === floorId);
  if (!floor) return {};
  const roomFloor = new Map(spec.rooms.map((r) => [r.id, r.floorId]));
  const all: Box[] = [
    ...slabBoxes(floor),
    ...spec.walls.filter((w) => w.floorId === floorId).flatMap((w) => wallBoxes(w, floor, wallCut)),
    ...spec.stairs.filter((s) => s.fromFloorId === floorId).flatMap((s) => stairBoxes(s, spec.floors)),
    ...spec.furniture.filter((f) => roomFloor.get(f.roomId) === floorId).flatMap((f) => furnitureBoxes(f, floor.elevation)),
  ];
  const grouped: Partial<Record<MaterialKey, Box[]>> = {};
  for (const b of all) (grouped[b.material] ??= []).push(b);
  return grouped;
}

/** Gable roof as a prism: ridge along x at the middle of the depth. */
export function roofShape(spec: PropertyModelSpec) {
  const roof = spec.roof;
  if (!roof) return null;
  const floor = spec.floors.find((f) => f.id === roof.onFloorId);
  if (!floor) return null;
  const { x, z, w, d } = spec.footprint;
  const base = floor.elevation + floor.wallHeight;
  return {
    x0: x - roof.overhang,
    x1: x + w + roof.overhang,
    z0: z - roof.overhang,
    z1: z + d + roof.overhang,
    zm: z + d / 2,
    base,
    ridge: base + roof.rise,
  };
}
