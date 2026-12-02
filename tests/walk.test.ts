import { describe, expect, it } from "vitest";
import { sampleTerraceSpec as spec } from "@/data/specs/sample-terrace";
import type { PropertyModelSpec } from "@/viewer/spec/types";
import {
  buildWalkWorld,
  collides,
  freeSpotInRoom,
  locate,
  standAt,
  supportAt,
  tryMove,
  validateWalkable,
  type WalkPos,
} from "@/viewer/walk/world";
import { movementFor, WALK_SPEED } from "@/viewer/walk/input";
import { createWalkStore } from "@/viewer/walk/walkStore";
import { walkthroughVisibility } from "@/viewer/spec/visibility";

const walk = spec.walkable!;
const world = buildWalkWorld(spec, walk);
const start: WalkPos = { x: walk.start.position[0], y: 0, z: walk.start.position[1] };

/** Moves in small steps along a list of straight legs. */
function walkPath(from: WalkPos, legs: [number, number][]) {
  let p = from;
  for (const [dx, dz] of legs) p = tryMove(world, p, dx, dz);
  return p;
}

describe("walk world", () => {
  it("the sample spec's walkthrough settings are valid", () => {
    expect(validateWalkable(spec)).toEqual([]);
  });

  it("reports a bad start point and settings", () => {
    const bad: PropertyModelSpec = {
      ...spec,
      walkable: { ...walk, start: { ...walk.start, position: [3, 2.4] }, radius: 0.9 },
    };
    expect(validateWalkable(bad)).toContain("walkable radius must be between 0.1 and 0.5 m");
    const inTable: PropertyModelSpec = { ...spec, walkable: { ...walk, start: { ...walk.start, position: [3, 2.4] } } };
    expect(validateWalkable(inTable)).toContain("walkable start is not a free spot on its floor");
    const noFloor: PropertyModelSpec = { ...spec, walkable: { ...walk, start: { ...walk.start, floorId: "x" } } };
    expect(validateWalkable(noFloor)[0]).toMatch(/unknown floor/);
  });

  it("walls stop the walker, keeping the body radius clear", () => {
    // Walk towards the left exterior wall (inner face at x = 0.1).
    const p = tryMove(world, start, -3, 0);
    expect(p.x).toBeGreaterThanOrEqual(0.1 + walk.radius - 1e-6);
    expect(p.x).toBeLessThan(0.1 + walk.radius + 0.06);
  });

  it("cannot leave the house through the front door (no ground outside)", () => {
    const p = tryMove(world, start, 0, -5);
    expect(p.z).toBeGreaterThanOrEqual(-1e-6);
    expect(supportAt(world, 1.2, -0.5, 0)).toBeNull();
  });

  it("slides along a wall instead of stopping dead", () => {
    const p = tryMove(world, { x: 0.4, y: 0, z: 1 }, -1, 1);
    expect(p.z).toBeGreaterThan(1.9);
  });

  it("door gaps let the walker through; window sills do not", () => {
    // Living → dining through the wide opening (x 0.3–2.3 at z = 4.5).
    const through = tryMove(world, { x: 1.2, y: 0, z: 4 }, 0, 1.5);
    expect(through.z).toBeGreaterThan(5);
    // The front window (x 3–5 at z = 0) is solid below its sill.
    expect(collides(world, 4, 0.2, 0)).toBe(true);
  });

  it("furniture is solid, low things like a shower tray are not", () => {
    expect(standAt(world, 3, 2.4, 0)).toBeNull(); // coffee table
    expect(standAt(world, 0.6, 5.1, 3)).toBe(3); // shower tray in the master bathroom
  });

  it("walks straight from the living room up the stairs", () => {
    const top = tryMove(world, { x: 5.3, y: 0, z: 4 }, 0, 5);
    expect(top.y).toBeCloseTo(3, 5);
    expect(locate(spec, world, top)).toMatchObject({ floorId: "floor-1", onStairs: false });
  });

  it("can also step onto the bottom of the flight from the side, and come back down", () => {
    // Step onto the bottom of the flight from the side, then climb.
    const top = walkPath({ x: 4.4, y: 0, z: 4.85 }, [
      [0.9, 0],
      [0, 4],
    ]);
    expect(top.y).toBeCloseTo(3, 5);
    expect(top.z).toBeGreaterThan(8.5);
    expect(locate(spec, world, top)).toMatchObject({ floorId: "floor-1", onStairs: false });

    const bottom = walkPath(top, [[0, -4]]);
    expect(bottom.y).toBeLessThan(0.35);
    expect(locate(spec, world, bottom)).toMatchObject({ floorId: "floor-0" });
  });

  it("the side of the stairs is solid halfway up, and the stairwell is a drop that cannot be walked into", () => {
    // From the dining room at the middle of the flight.
    const p = tryMove(world, { x: 4.2, y: 0, z: 6.5 }, 2, 0);
    expect(p.x).toBeLessThanOrEqual(4.7 - walk.radius + 1e-6);
    // From the upper corridor, towards the stairwell.
    const q = tryMove(world, { x: 4, y: 3, z: 6.5 }, 2, 0);
    expect(q.x).toBeLessThanOrEqual(4.6 + 1e-6);
    expect(q.y).toBe(3);
  });

  it("locates the room, the floor and the stairs", () => {
    expect(locate(spec, world, start)).toEqual({ floorId: "floor-0", roomId: "living", onStairs: false });
    expect(locate(spec, world, { x: 5.3, y: 1.5, z: 6.3 })).toEqual({ floorId: "floor-0", roomId: null, onStairs: true });
    expect(locate(spec, world, { x: 4.5, y: 3, z: 12 })).toMatchObject({ roomId: "bed-3" });
    // The upstairs landing is not a room.
    expect(locate(spec, world, { x: 4, y: 3, z: 9 })).toEqual({ floorId: "floor-1", roomId: null, onStairs: false });
  });

  it("every room has a free spot to jump to, on its own floor", () => {
    for (const r of spec.rooms) {
      const spot = freeSpotInRoom(spec, world, r)!;
      expect(spot, r.id).not.toBeNull();
      expect(locate(spec, world, spot).roomId, r.id).toBe(r.id);
    }
  });

  it("every room can be reached on foot from the start", () => {
    // Breadth-first search over a 10 cm grid using the real move function.
    const step = 0.1;
    const key = (p: WalkPos) => `${Math.round(p.x / step)},${Math.round(p.z / step)},${Math.round(p.y * 10)}`;
    const seen = new Map<string, WalkPos>([[key(start), start]]);
    const queue: WalkPos[] = [start];
    while (queue.length > 0) {
      const p = queue.shift()!;
      for (const [dx, dz] of [
        [step, 0],
        [-step, 0],
        [0, step],
        [0, -step],
      ]) {
        const n = tryMove(world, p, dx, dz);
        if (Math.abs(n.x - (p.x + dx)) > 1e-6 || Math.abs(n.z - (p.z + dz)) > 1e-6) continue;
        const k = key(n);
        if (seen.has(k)) continue;
        seen.set(k, n);
        queue.push(n);
      }
    }
    const reached = new Set([...seen.values()].map((p) => locate(spec, world, p).roomId));
    for (const r of spec.rooms) expect(reached.has(r.id), r.id).toBe(true);
  });
});

describe("walk input", () => {
  const keys = (...k: string[]) => ({ keys: new Set(k), joy: { x: 0, y: 0 } });

  it("W walks forwards along the heading; A and D step sideways", () => {
    const f = movementFor(keys("KeyW"), 0, 1);
    expect(f.dx).toBeCloseTo(0);
    expect(f.dz).toBeCloseTo(WALK_SPEED);
    // Facing +z, the walker's right-hand side is -x.
    expect(movementFor(keys("KeyD"), 0, 1).dx).toBeCloseTo(-WALK_SPEED);
    expect(movementFor(keys("KeyA"), 0, 1).dx).toBeCloseTo(WALK_SPEED);
    // Facing +x after a quarter turn.
    expect(movementFor(keys("ArrowUp"), Math.PI / 2, 1).dx).toBeCloseTo(WALK_SPEED);
  });

  it("arrow keys turn; diagonal moves are not faster", () => {
    expect(movementFor(keys("ArrowLeft"), 0, 0.5).dHeading).toBeGreaterThan(0);
    expect(movementFor(keys("ArrowRight"), 0, 0.5).dHeading).toBeLessThan(0);
    const d = movementFor(keys("KeyW", "KeyD"), 0, 1);
    expect(Math.hypot(d.dx, d.dz)).toBeCloseTo(WALK_SPEED);
  });

  it("the joystick moves in proportion to how far it is pushed", () => {
    const half = movementFor({ keys: new Set(), joy: { x: 0, y: 0.5 } }, 0, 1);
    expect(half.dz).toBeCloseTo(WALK_SPEED / 2);
  });
});

describe("walk store", () => {
  it("starts at the entrance, in the living room, with help open", () => {
    const s = createWalkStore(spec).getState();
    expect(s.location).toEqual({ floorId: "floor-0", roomId: "living", onStairs: false });
    expect(s.request.pos).toEqual(start);
    expect(s.helpOpen).toBe(true);
  });

  it("goes to a room on another floor and back to the start", () => {
    const store = createWalkStore(spec);
    store.getState().goToRoom("bed-3");
    let s = store.getState();
    expect(s.request.nonce).toBe(1);
    expect(s.request.pos.y).toBe(3);
    expect(s.location.roomId).toBe("bed-3");
    store.getState().goToStart();
    s = store.getState();
    expect(s.request.nonce).toBe(2);
    expect(s.request.heading).toBe(walk.start.heading);
    expect(s.location.roomId).toBe("living");
    store.getState().goToRoom("nope");
    expect(store.getState().request.nonce).toBe(2);
  });

  it("only updates the location when it changes", () => {
    const store = createWalkStore(spec);
    const before = store.getState().location;
    store.getState().setLocation({ ...before });
    expect(store.getState().location).toBe(before);
    store.getState().setLocation({ floorId: "floor-0", roomId: null, onStairs: true });
    expect(store.getState().location.onStairs).toBe(true);
  });

  it("help can be hidden and shown again", () => {
    const store = createWalkStore(spec);
    store.getState().setHelpOpen(false);
    expect(store.getState().helpOpen).toBe(false);
    store.getState().setHelpOpen(true);
    expect(store.getState().helpOpen).toBe(true);
  });

  it("refuses a spec without walkthrough settings", () => {
    expect(() => createWalkStore({ ...spec, walkable: undefined })).toThrow(/no walkthrough settings/);
  });
});

describe("walkthrough visibility", () => {
  it("shows every floor in place, full walls and the roof", () => {
    const v = walkthroughVisibility(spec);
    expect(Object.values(v.floors).every(Boolean)).toBe(true);
    expect(Object.values(v.offsets).every((o) => o.every((n) => n === 0))).toBe(true);
    expect(v).toMatchObject({ roof: true, wallsCut: false, hotspots: false });
  });
});
