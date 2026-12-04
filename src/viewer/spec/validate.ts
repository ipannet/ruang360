import type { RoomInfo } from "@/data/types";
import type { PropertyModelSpec, Rect, WallDef } from "./types";

const EPS = 1e-6;

export function wallLength(w: WallDef): number {
  return Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]);
}

export function wallAxis(w: WallDef): "x" | "z" | null {
  if (Math.abs(w.from[1] - w.to[1]) < EPS && Math.abs(w.from[0] - w.to[0]) > EPS) return "x";
  if (Math.abs(w.from[0] - w.to[0]) < EPS && Math.abs(w.from[1] - w.to[1]) > EPS) return "z";
  return null;
}

function inside(inner: Rect, outer: Rect): boolean {
  return (
    inner.x >= outer.x - EPS &&
    inner.z >= outer.z - EPS &&
    inner.x + inner.w <= outer.x + outer.w + EPS &&
    inner.z + inner.d <= outer.z + outer.d + EPS
  );
}

function dupes(ids: string[]): string[] {
  const seen = new Set<string>();
  const out = new Set<string>();
  for (const id of ids) (seen.has(id) ? out : seen).add(id);
  return [...out];
}

/**
 * Checks a spec for broken references and impossible geometry. Returns a
 * list of human-readable problems; an empty list means the spec is valid.
 */
export function validateSpec(spec: PropertyModelSpec): string[] {
  const errors: string[] = [];
  const floorIds = new Set(spec.floors.map((f) => f.id));
  const presetIds = new Set(spec.cameraPresets.map((p) => p.id));
  const floorById = new Map(spec.floors.map((f) => [f.id, f]));

  const groups: [string, string[]][] = [
    ["floor", spec.floors.map((f) => f.id)],
    ["room", spec.rooms.map((r) => r.id)],
    ["wall", spec.walls.map((w) => w.id)],
    ["stair", spec.stairs.map((s) => s.id)],
    ["furniture", spec.furniture.map((f) => f.id)],
    ["camera preset", spec.cameraPresets.map((p) => p.id)],
    ["hotspot", spec.hotspots.map((h) => h.id)],
    ["tour", spec.tours.map((t) => t.id)],
  ];
  for (const [kind, ids] of groups) for (const id of dupes(ids)) errors.push(`Duplicate ${kind} id "${id}"`);

  const levels = spec.floors.map((f) => f.level).sort((a, b) => a - b);
  levels.forEach((lvl, i) => {
    if (lvl !== i) errors.push(`Floor levels must run 0..n-1 without gaps (found ${levels.join(", ")})`);
  });
  if (spec.floors.length === 0) errors.push("Spec has no floors");

  for (const f of spec.floors) {
    if (f.wallHeight <= 0) errors.push(`Floor "${f.id}" has no wall height`);
    if (!presetIds.has(f.cameraPresetId)) errors.push(`Floor "${f.id}" uses unknown camera preset "${f.cameraPresetId}"`);
    for (const s of f.slabs) if (!inside(s, spec.footprint)) errors.push(`Slab on "${f.id}" is outside the footprint`);
  }

  for (const r of spec.rooms) {
    if (!floorIds.has(r.floorId)) errors.push(`Room "${r.id}" is on unknown floor "${r.floorId}"`);
    if (!presetIds.has(r.cameraPresetId)) errors.push(`Room "${r.id}" uses unknown camera preset "${r.cameraPresetId}"`);
    if (r.bounds.w <= 0 || r.bounds.d <= 0) errors.push(`Room "${r.id}" has an empty footprint`);
    if (!inside(r.bounds, spec.footprint)) errors.push(`Room "${r.id}" is outside the footprint`);
  }

  for (const w of spec.walls) {
    const floor = floorById.get(w.floorId);
    if (!floor) {
      errors.push(`Wall "${w.id}" is on unknown floor "${w.floorId}"`);
      continue;
    }
    if (!wallAxis(w)) {
      errors.push(`Wall "${w.id}" must run along the x or z axis`);
      continue;
    }
    const len = wallLength(w);
    const sorted = [...w.openings].sort((a, b) => a.at - b.at);
    sorted.forEach((o, i) => {
      if (o.at - o.width / 2 < -EPS || o.at + o.width / 2 > len + EPS)
        errors.push(`Opening ${i} on wall "${w.id}" does not fit in the wall`);
      if (o.sill + o.height > floor.wallHeight + EPS) errors.push(`Opening ${i} on wall "${w.id}" is taller than the wall`);
      const next = sorted[i + 1];
      if (next && o.at + o.width / 2 > next.at - next.width / 2 + EPS)
        errors.push(`Openings on wall "${w.id}" overlap`);
    });
  }

  for (const s of spec.stairs) {
    if (!floorIds.has(s.fromFloorId) || !floorIds.has(s.toFloorId)) errors.push(`Stair "${s.id}" links unknown floors`);
    if (s.steps < 2) errors.push(`Stair "${s.id}" needs at least 2 steps`);
    if (!inside(s.bounds, spec.footprint)) errors.push(`Stair "${s.id}" is outside the footprint`);
  }

  const roomById = new Map(spec.rooms.map((r) => [r.id, r]));
  for (const f of spec.furniture) {
    const room = roomById.get(f.roomId);
    if (!room) {
      errors.push(`Furniture "${f.id}" is in unknown room "${f.roomId}"`);
      continue;
    }
    const [x, z] = f.position;
    const b = room.bounds;
    if (x < b.x || x > b.x + b.w || z < b.z || z > b.z + b.d)
      errors.push(`Furniture "${f.id}" is placed outside room "${f.roomId}"`);
  }

  if (spec.roof && !floorIds.has(spec.roof.onFloorId)) errors.push(`Roof sits on unknown floor "${spec.roof.onFloorId}"`);
  for (const id of Object.values(spec.defaultPresets))
    if (!presetIds.has(id)) errors.push(`Default camera preset "${id}" does not exist`);

  for (const h of spec.hotspots) {
    const room = roomById.get(h.roomId);
    if (!room) {
      errors.push(`Hotspot "${h.id}" is in unknown room "${h.roomId}"`);
      continue;
    }
    const floor = floorById.get(room.floorId);
    const [x, y, z] = h.position;
    const b = room.bounds;
    if (x < b.x || x > b.x + b.w || z < b.z || z > b.z + b.d) errors.push(`Hotspot "${h.id}" is outside room "${h.roomId}"`);
    if (floor && (y < floor.elevation || y > floor.elevation + floor.wallHeight))
      errors.push(`Hotspot "${h.id}" is not between its floor and ceiling`);
  }

  for (const tour of spec.tours) {
    if (tour.steps.length === 0) errors.push(`Tour "${tour.id}" has no steps`);
    tour.steps.forEach((step, i) => {
      if (!presetIds.has(step.presetId)) errors.push(`Tour "${tour.id}" step ${i + 1} uses unknown camera preset "${step.presetId}"`);
      if (step.roomId && !roomById.has(step.roomId)) errors.push(`Tour "${tour.id}" step ${i + 1} uses unknown room "${step.roomId}"`);
      if (step.floorId && !floorIds.has(step.floorId)) errors.push(`Tour "${tour.id}" step ${i + 1} uses unknown floor "${step.floorId}"`);
      if (step.dwellMs < 1000) errors.push(`Tour "${tour.id}" step ${i + 1} is too short to read`);
    });
  }
  if (spec.source === "glb" && !spec.modelUrl) errors.push("GLB spec needs a modelUrl");
  return errors;
}

/**
 * Checks that the property's room list and the model spec describe the same
 * rooms on the same floors, so the room list and the 3D model never disagree.
 */
export function crossCheckRooms(spec: PropertyModelSpec, rooms: RoomInfo[]): string[] {
  const errors: string[] = [];
  const specRooms = new Map(spec.rooms.map((r) => [r.id, r]));
  const infoIds = new Set(rooms.map((r) => r.id));
  for (const info of rooms) {
    const r = specRooms.get(info.id);
    if (!r) errors.push(`Room "${info.id}" is listed on the property but missing from the model`);
    else if (r.floorId !== info.floorId) errors.push(`Room "${info.id}" is on "${info.floorId}" in the listing but "${r.floorId}" in the model`);
    else if (r.type !== info.type) errors.push(`Room "${info.id}" has type "${info.type}" in the listing but "${r.type}" in the model`);
  }
  for (const id of specRooms.keys()) if (!infoIds.has(id)) errors.push(`Model room "${id}" is not listed on the property`);
  return errors;
}
