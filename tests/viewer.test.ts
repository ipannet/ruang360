import { describe, expect, it } from "vitest";
import { sampleTerraceSpec as spec } from "@/data/specs/sample-terrace";
import { sampleProperties } from "@/data/sample-properties";
import { getModelSpec } from "@/lib/data";
import { crossCheckRooms, validateSpec } from "@/viewer/spec/validate";
import { computeVisibility, ALL_FLOORS } from "@/viewer/spec/visibility";
import { floorBoxes, furnitureBoxes, roofShape, stairBoxes, wallBoxes, wallPieces } from "@/viewer/procedural/layout";
import { createViewerStore } from "@/viewer/store/viewerStore";
import { classifyTier } from "@/viewer/capabilities";
import type { PropertyModelSpec } from "@/viewer/spec/types";

const clone = (): PropertyModelSpec => structuredClone(spec);

describe("sample terrace spec", () => {
  it("is valid", () => {
    expect(validateSpec(spec)).toEqual([]);
  });

  it("matches the property's room list exactly", () => {
    const terrace = sampleProperties.find((p) => p.modelSpecId === spec.id)!;
    expect(crossCheckRooms(spec, terrace.rooms)).toEqual([]);
  });

  it("has the rooms the brief requires", () => {
    const types = new Set(spec.rooms.map((r) => r.type));
    for (const t of ["living", "kitchen", "bedroom", "bathroom"] as const) expect(types).toContain(t);
    expect(spec.stairs.length).toBeGreaterThan(0);
    expect(spec.roof).toBeDefined();
    expect(spec.walls.some((w) => w.openings.some((o) => o.kind === "door"))).toBe(true);
    expect(spec.walls.some((w) => w.openings.some((o) => o.kind === "window"))).toBe(true);
    expect(spec.isIllustrative).toBe(true);
  });

  it("is reachable through the data boundary", async () => {
    expect(await getModelSpec("sample-terrace-v1")).toBe(spec);
    expect(await getModelSpec("missing")).toBeUndefined();
  });
});

describe("validateSpec catches broken data", () => {
  it("unknown floor, preset and room references", () => {
    const s = clone();
    s.rooms[0].floorId = "nope";
    s.rooms[1].cameraPresetId = "nope";
    s.furniture[0].roomId = "nope";
    const errors = validateSpec(s).join("\n");
    expect(errors).toMatch(/unknown floor "nope"/);
    expect(errors).toMatch(/unknown camera preset "nope"/);
    expect(errors).toMatch(/unknown room "nope"/);
  });

  it("duplicate ids, diagonal walls, openings that do not fit or overlap", () => {
    const s = clone();
    s.rooms[1].id = s.rooms[0].id;
    s.walls[0].to = [5, 1];
    s.walls[1].openings.push({ kind: "window", at: 5.9, width: 1, height: 1, sill: 1 });
    s.walls[4].openings.push({ kind: "door", at: 2.6, width: 1, height: 2, sill: 0 });
    const errors = validateSpec(s).join("\n");
    expect(errors).toMatch(/Duplicate room id/);
    expect(errors).toMatch(/must run along the x or z axis/);
    expect(errors).toMatch(/does not fit/);
    expect(errors).toMatch(/overlap/);
  });

  it("rooms outside the plot and furniture outside its room", () => {
    const s = clone();
    s.rooms[0].bounds = { x: 5, z: 0, w: 3, d: 2 };
    s.furniture[0].position = [3, 13];
    const errors = validateSpec(s).join("\n");
    expect(errors).toMatch(/outside the footprint/);
    expect(errors).toMatch(/placed outside room/);
  });

  it("room list and model disagreeing", () => {
    const terrace = sampleProperties.find((p) => p.modelSpecId === spec.id)!;
    const rooms = terrace.rooms.filter((r) => r.id !== "utility").map((r) => (r.id === "living" ? { ...r, floorId: "floor-1" } : r));
    const errors = crossCheckRooms(spec, rooms).join("\n");
    expect(errors).toMatch(/"living" is on "floor-1"/);
    expect(errors).toMatch(/"utility" is not listed/);
  });
});

describe("procedural layout", () => {
  it("cuts a door and a window out of a wall", () => {
    const pieces = wallPieces(6, 2.8, [
      { kind: "door", at: 1, width: 1, height: 2.1, sill: 0 },
      { kind: "window", at: 4, width: 2, height: 1.4, sill: 0.8 },
    ]);
    expect(pieces).toEqual([
      { a0: 0, a1: 0.5, y0: 0, y1: 2.8 },
      { a0: 0.5, a1: 1.5, y0: 2.1, y1: 2.8 },
      { a0: 1.5, a1: 3, y0: 0, y1: 2.8 },
      { a0: 3, a1: 5, y0: 0, y1: 0.8 },
      { a0: 3, a1: 5, y0: 2.2, y1: 2.8 },
      { a0: 5, a1: 6, y0: 0, y1: 2.8 },
    ]);
  });

  it("solid wall volume equals the wall minus its openings", () => {
    const front = spec.walls.find((w) => w.id === "g-front")!;
    const floor = spec.floors[0];
    const boxes = wallBoxes(front, floor);
    const solid = boxes.filter((b) => b.material === "wall").reduce((v, b) => v + b.size[0] * b.size[1] * b.size[2], 0);
    const len = 6 + front.thickness; // exterior walls along x cover the corners
    const openings = front.openings.reduce((a, o) => a + o.width * o.height, 0);
    expect(solid).toBeCloseTo((len * floor.wallHeight - openings) * front.thickness, 6);
    expect(boxes.filter((b) => b.material === "glass")).toHaveLength(1);
  });

  it("stairs climb from one floor to the next", () => {
    const steps = stairBoxes(spec.stairs[0], spec.floors);
    expect(steps).toHaveLength(16);
    const top = steps[steps.length - 1];
    expect(top.center[1] + top.size[1] / 2).toBeCloseTo(3, 6);
  });

  it("rotated furniture stays axis-aligned with swapped size", () => {
    const item = spec.furniture.find((f) => f.id === "counter-side")!;
    const [base] = furnitureBoxes(item, 0);
    expect(base.size[0]).toBeCloseTo(0.6);
    expect(base.size[2]).toBeCloseTo(3.0);
  });

  it("every floor produces walls, slab and furniture; roof sits on the upper walls", () => {
    for (const f of spec.floors) {
      const g = floorBoxes(spec, f.id);
      expect(g.wall?.length).toBeGreaterThan(0);
      expect(g.slab?.length).toBeGreaterThan(0);
      expect((g.wood?.length ?? 0) + (g.fixture?.length ?? 0)).toBeGreaterThan(0);
    }
    expect(roofShape(spec)).toMatchObject({ base: 5.8, ridge: 7.6, x0: -0.5, x1: 6.5 });
  });
});

describe("visibility", () => {
  it("all floors show everything and the roof", () => {
    expect(computeVisibility(spec, { mode: "exterior", activeFloorId: ALL_FLOORS, roofVisible: true, wallsCut: false })).toMatchObject({
      floors: { "floor-0": true, "floor-1": true },
      offsets: { "floor-0": [0, 0, 0], "floor-1": [0, 0, 0] },
      roof: true,
      roofAvailable: true,
      hotspots: false,
    });
  });

  it("ground floor hides the upper floor and the roof", () => {
    const v = computeVisibility(spec, { mode: "interior", activeFloorId: "floor-0", roofVisible: true, wallsCut: false });
    expect(v.floors).toEqual({ "floor-0": true, "floor-1": false });
    expect(v.roof).toBe(false);
    expect(v.roofAvailable).toBe(false);
  });

  it("roof follows the toggle when the top floor is shown", () => {
    expect(computeVisibility(spec, { mode: "exterior", activeFloorId: "floor-1", roofVisible: false, wallsCut: false }).roof).toBe(false);
  });
});

describe("viewer store", () => {
  it("starts outside with the roof on", () => {
    const s = createViewerStore(spec).getState();
    expect(s).toMatchObject({ mode: "exterior", activeFloorId: ALL_FLOORS, roofVisible: true, selectedRoomId: null });
    expect(s.camera.presetId).toBe("exterior");
  });

  it("interior mode removes the roof, picks the ground floor and moves the camera", () => {
    const store = createViewerStore(spec);
    store.getState().setMode("interior");
    expect(store.getState()).toMatchObject({ mode: "interior", roofVisible: false, activeFloorId: "floor-0" });
    expect(store.getState().camera).toEqual({ presetId: "floor-0", nonce: 1 });
  });

  it("selecting a room switches to its floor and frames it; exterior clears it", () => {
    const store = createViewerStore(spec);
    store.getState().selectRoom("bed-3");
    expect(store.getState()).toMatchObject({ mode: "interior", activeFloorId: "floor-1", selectedRoomId: "bed-3" });
    expect(store.getState().camera.presetId).toBe("room-bed-3");
    store.getState().setMode("exterior");
    expect(store.getState()).toMatchObject({ selectedRoomId: null, activeFloorId: ALL_FLOORS, roofVisible: true });
  });

  it("changing floor drops a room on another floor; unknown ids are ignored", () => {
    const store = createViewerStore(spec);
    store.getState().selectRoom("kitchen");
    store.getState().selectFloor("floor-1");
    expect(store.getState()).toMatchObject({ activeFloorId: "floor-1", selectedRoomId: null });
    expect(store.getState().camera.presetId).toBe("floor-1");
    store.getState().selectFloor("nope");
    store.getState().selectRoom("nope");
    expect(store.getState()).toMatchObject({ activeFloorId: "floor-1", selectedRoomId: null });
  });

  it("reset camera re-applies the current home view", () => {
    const store = createViewerStore(spec);
    store.getState().resetCamera();
    expect(store.getState().camera).toEqual({ presetId: "exterior", nonce: 1 });
    store.getState().selectRoom("living");
    store.getState().resetCamera();
    expect(store.getState().camera.presetId).toBe("room-living");
  });

  it("roof toggle, zoom and quality", () => {
    const store = createViewerStore(spec);
    store.getState().toggleRoof();
    expect(store.getState().roofVisible).toBe(false);
    store.getState().zoomBy(0.8);
    store.getState().zoomBy(0.8);
    expect(store.getState().zoom).toEqual({ factor: 0.8, nonce: 2 });
    store.getState().setQuality("low");
    expect(store.getState().quality).toBe("low");
  });
});

describe("quality tier", () => {
  it("classifies devices", () => {
    expect(classifyTier({ cores: 2, touch: true })).toBe("low");
    expect(classifyTier({ cores: 8, memoryGb: 2, touch: false })).toBe("low");
    expect(classifyTier({ cores: 8, memoryGb: 8, touch: true })).toBe("mid");
    expect(classifyTier({ cores: 4, touch: false })).toBe("mid");
    expect(classifyTier({ cores: 12, memoryGb: 8, touch: false })).toBe("high");
  });
});
