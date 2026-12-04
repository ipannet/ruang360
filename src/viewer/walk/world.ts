import { furnitureBoxes, wallPieces } from "../procedural/layout";
import type { PropertyModelSpec, RoomDef, WalkableDef } from "../spec/types";
import { wallAxis, wallLength } from "../spec/validate";

/**
 * Pure collision maths for the first-person walkthrough. Everything is derived
 * from the spec (slabs, walls with their openings, stairs, furniture), so a new
 * model needs no separate collision data. No three.js here.
 *
 * Positions are { x, y, z } with y at the walker's feet.
 */

/** Axis-aligned solid box. */
export type Blocker = { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number };
/** Walkable floor area at a fixed height. */
export type Surface = { x0: number; x1: number; z0: number; z1: number; y: number; floorId: string };
/** A flight of stairs as a slope that climbs towards +z, from y0 at z0 to y1 at z1. */
export type Ramp = { id: string; x0: number; x1: number; z0: number; z1: number; y0: number; y1: number };

export type WalkWorld = {
  surfaces: Surface[];
  ramps: Ramp[];
  blockers: Blocker[];
  radius: number;
  maxStep: number;
  eyeHeight: number;
  /** Top of the walker's body above the feet: the camera plus a little clearance. */
  headroom: number;
};

export type WalkPos = { x: number; y: number; z: number };

/** Longest distance moved in one collision check, so fast moves cannot skip through thin walls. */
const SUBSTEP = 0.05;
const EPS = 1e-6;

export function buildWalkWorld(spec: PropertyModelSpec, walkable: WalkableDef): WalkWorld {
  const floorById = new Map(spec.floors.map((f) => [f.id, f]));
  const roomFloor = new Map(spec.rooms.map((r) => [r.id, r.floorId]));

  const surfaces: Surface[] = spec.floors.flatMap((f) =>
    f.slabs.map((s) => ({ x0: s.x, x1: s.x + s.w, z0: s.z, z1: s.z + s.d, y: f.elevation, floorId: f.id })),
  );

  const ramps: Ramp[] = spec.stairs.flatMap((s) => {
    const from = floorById.get(s.fromFloorId);
    const to = floorById.get(s.toFloorId);
    if (!from || !to) return [];
    const b = s.bounds;
    return [{ id: s.id, x0: b.x, x1: b.x + b.w, z0: b.z, z1: b.z + b.d, y0: from.elevation, y1: to.elevation }];
  });

  const blockers: Blocker[] = [];
  for (const wall of spec.walls) {
    const floor = floorById.get(wall.floorId);
    const axis = wallAxis(wall);
    if (!floor || !axis) continue;
    const half = wall.thickness / 2;
    const sign = axis === "x" ? Math.sign(wall.to[0] - wall.from[0]) : Math.sign(wall.to[1] - wall.from[1]);
    // Door gaps are left open; window sills and lintels stay solid.
    for (const p of wallPieces(wallLength(wall), floor.wallHeight, wall.openings)) {
      const y0 = floor.elevation + p.y0;
      const y1 = floor.elevation + p.y1;
      if (axis === "x") {
        const a = wall.from[0] + sign * p.a0;
        const b = wall.from[0] + sign * p.a1;
        blockers.push({ x0: Math.min(a, b), x1: Math.max(a, b), z0: wall.from[1] - half, z1: wall.from[1] + half, y0, y1 });
      } else {
        const a = wall.from[1] + sign * p.a0;
        const b = wall.from[1] + sign * p.a1;
        blockers.push({ x0: wall.from[0] - half, x1: wall.from[0] + half, z0: Math.min(a, b), z1: Math.max(a, b), y0, y1 });
      }
    }
  }
  for (const item of spec.furniture) {
    const floor = floorById.get(roomFloor.get(item.roomId) ?? "");
    if (!floor) continue;
    for (const b of furnitureBoxes(item, floor.elevation)) {
      const [cx, cy, cz] = b.center;
      const [sx, sy, sz] = b.size;
      blockers.push({ x0: cx - sx / 2, x1: cx + sx / 2, z0: cz - sz / 2, z1: cz + sz / 2, y0: cy - sy / 2, y1: cy + sy / 2 });
    }
  }

  return {
    surfaces,
    ramps,
    blockers,
    radius: walkable.radius,
    maxStep: walkable.maxStep,
    eyeHeight: walkable.eyeHeight,
    headroom: walkable.eyeHeight + 0.2,
  };
}

const inside = (r: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) =>
  x >= r.x0 - EPS && x <= r.x1 + EPS && z >= r.z0 - EPS && z <= r.z1 + EPS;

export const rampHeight = (r: Ramp, z: number) => r.y0 + ((Math.min(Math.max(z, r.z0), r.z1) - r.z0) / (r.z1 - r.z0)) * (r.y1 - r.y0);

/**
 * Height of the ground under (x, z) that can be reached from feet at `foot`, or
 * null when there is none: a wall-less edge, the stairwell, a stair side that is
 * too high, or outside the house. Stairs take precedence over the slab below them.
 */
export function supportAt(world: WalkWorld, x: number, z: number, foot: number): number | null {
  const ramp = world.ramps.find((r) => inside(r, x, z));
  if (ramp) {
    const h = rampHeight(ramp, z);
    return Math.abs(h - foot) <= world.maxStep ? h : null;
  }
  let best: number | null = null;
  for (const s of world.surfaces) {
    if (!inside(s, x, z) || Math.abs(s.y - foot) > world.maxStep) continue;
    if (best === null || Math.abs(s.y - foot) < Math.abs(best - foot)) best = s.y;
  }
  return best;
}

/** Distance squared from a point to a rectangle on the ground plane. */
function distSq(r: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) {
  const dx = Math.max(r.x0 - x, 0, x - r.x1);
  const dz = Math.max(r.z0 - z, 0, z - r.z1);
  return dx * dx + dz * dz;
}

/** True when the walker's body at (x, z) with feet at `foot` touches something solid. */
export function collides(world: WalkWorld, x: number, z: number, foot: number): boolean {
  const r2 = world.radius * world.radius - EPS;
  // Anything lower than a step can be stepped over; the body ends at the headroom.
  const low = foot + world.maxStep;
  const high = foot + world.headroom;
  for (const b of world.blockers) {
    if (b.y1 <= low || b.y0 >= high) continue;
    if (distSq(b, x, z) < r2) return true;
  }
  // The side of a flight of stairs is solid where it is higher than a step.
  for (const r of world.ramps) {
    if (inside(r, x, z) || distSq(r, x, z) >= r2) continue;
    const zc = Math.min(Math.max(z, r.z0), r.z1);
    if (rampHeight(r, zc) > low) return true;
  }
  return false;
}

/** The feet height at (x, z) if the walker can stand there coming from `foot`, else null. */
export function standAt(world: WalkWorld, x: number, z: number, foot: number): number | null {
  const y = supportAt(world, x, z, foot);
  if (y === null || collides(world, x, z, y)) return null;
  return y;
}

/**
 * Moves by (dx, dz) as far as possible, sliding along walls: each small step
 * tries the full move, then x only, then z only. Climbs stairs on the way.
 */
export function tryMove(world: WalkWorld, pos: WalkPos, dx: number, dz: number): WalkPos {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / SUBSTEP));
  const sx = dx / steps;
  const sz = dz / steps;
  let { x, y, z } = pos;
  for (let i = 0; i < steps; i++) {
    const both = standAt(world, x + sx, z + sz, y);
    if (both !== null) {
      x += sx;
      z += sz;
      y = both;
      continue;
    }
    const onlyX = sx !== 0 ? standAt(world, x + sx, z, y) : null;
    if (onlyX !== null) {
      x += sx;
      y = onlyX;
      continue;
    }
    const onlyZ = sz !== 0 ? standAt(world, x, z + sz, y) : null;
    if (onlyZ !== null) {
      z += sz;
      y = onlyZ;
      continue;
    }
    break;
  }
  return { x, y, z };
}

export type WalkLocation = { floorId: string; roomId: string | null; onStairs: boolean };

/** Which floor and room the walker is in. On the stairs, the floor is the one the flight starts from. */
export function locate(spec: PropertyModelSpec, world: WalkWorld, pos: WalkPos): WalkLocation {
  const onStairs = world.ramps.some((r) => inside(r, pos.x, pos.z));
  const sorted = [...spec.floors].sort((a, b) => a.elevation - b.elevation);
  let floor = sorted[0];
  for (const f of sorted) if (f.elevation <= pos.y + 0.01) floor = f;
  const room = onStairs
    ? undefined
    : spec.rooms.find(
        (r) =>
          r.floorId === floor.id &&
          pos.x >= r.bounds.x &&
          pos.x <= r.bounds.x + r.bounds.w &&
          pos.z >= r.bounds.z &&
          pos.z <= r.bounds.z + r.bounds.d,
      );
  return { floorId: floor.id, roomId: room?.id ?? null, onStairs };
}

/**
 * A free standing spot inside a room, as close to its centre as possible
 * (furniture often sits in the middle). Searches outwards in 10 cm rings.
 */
export function freeSpotInRoom(spec: PropertyModelSpec, world: WalkWorld, room: RoomDef): WalkPos | null {
  const floor = spec.floors.find((f) => f.id === room.floorId);
  if (!floor) return null;
  const { x, z, w, d } = room.bounds;
  const cx = x + w / 2;
  const cz = z + d / 2;
  const m = world.radius;
  const step = 0.1;
  const rings = Math.ceil(Math.max(w, d) / 2 / step);
  for (let ring = 0; ring <= rings; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
        const px = cx + i * step;
        const pz = cz + j * step;
        if (px < x + m || px > x + w - m || pz < z + m || pz > z + d - m) continue;
        // Must be on this room's floor, not on the stairs.
        if (world.ramps.some((r) => inside(r, px, pz))) continue;
        if (standAt(world, px, pz, floor.elevation) === floor.elevation) return { x: px, y: floor.elevation, z: pz };
      }
    }
  }
  return null;
}

/** Problems with a spec's walkthrough settings; empty when it can be walked. */
export function validateWalkable(spec: PropertyModelSpec): string[] {
  const walk = spec.walkable;
  if (!walk) return [];
  const errors: string[] = [];
  const floor = spec.floors.find((f) => f.id === walk.start.floorId);
  if (!floor) errors.push(`walkable start: unknown floor "${walk.start.floorId}"`);
  if (walk.eyeHeight < 1.2 || walk.eyeHeight > 2) errors.push("walkable eyeHeight must be between 1.2 and 2 m");
  if (walk.radius < 0.1 || walk.radius > 0.5) errors.push("walkable radius must be between 0.1 and 0.5 m");
  if (walk.maxStep <= 0 || walk.maxStep > 0.5) errors.push("walkable maxStep must be above 0 and at most 0.5 m");
  if (errors.length > 0 || !floor) return errors;

  const world = buildWalkWorld(spec, walk);
  const [sx, sz] = walk.start.position;
  if (standAt(world, sx, sz, floor.elevation) !== floor.elevation) errors.push("walkable start is not a free spot on its floor");
  for (const r of spec.rooms) if (!freeSpotInRoom(spec, world, r)) errors.push(`room "${r.id}" has no free spot to walk to`);
  return errors;
}
