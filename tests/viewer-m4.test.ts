import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry } from "three";
import { sampleTerraceSpec as spec } from "@/data/specs/sample-terrace";
import { sampleTerraceGlbSpec as glbSpec } from "@/data/specs/sample-terrace-glb";
import { validateSpec } from "@/viewer/spec/validate";
import { ALL_FLOORS, computeVisibility, DOLLHOUSE_GAP, WALL_CUT_HEIGHT } from "@/viewer/spec/visibility";
import { floorBoxes } from "@/viewer/procedural/layout";
import { createViewerStore } from "@/viewer/store/viewerStore";
import { easeInOutCubic, lerp3, transitionProgress } from "@/viewer/camera/transition";
import { nodeFloorLevel, readGlb, requiredGlbNodes, validateGlb } from "@/viewer/spec/glb";
import { applyGlbState, indexGlb, passesClicks, roomOf } from "@/viewer/adapters/glbScene";
import { ROOM_COLORS } from "@/viewer/procedural/palette";
import type { PropertyModelSpec } from "@/viewer/spec/types";

const clone = (): PropertyModelSpec => structuredClone(spec);
const vis = (over: Partial<Parameters<typeof computeVisibility>[1]> = {}) =>
  computeVisibility(spec, { mode: "exterior", activeFloorId: ALL_FLOORS, roofVisible: true, wallsCut: false, ...over });

describe("dollhouse and cut-away visibility", () => {
  it("dollhouse shows every floor side by side on the ground, without a roof", () => {
    const v = vis({ mode: "dollhouse", activeFloorId: "floor-0" });
    expect(v.floors).toEqual({ "floor-0": true, "floor-1": true });
    expect(v.offsets["floor-0"]).toEqual([0, 0, 0]);
    expect(v.offsets["floor-1"]).toEqual([-(spec.footprint.w + DOLLHOUSE_GAP), -3, 0]);
    expect(v.roof).toBe(false);
    expect(v.roofAvailable).toBe(false);
    expect(v.hotspots).toBe(true);
  });

  it("cut-away walls stop at the cut height and drop window glass", () => {
    const full = floorBoxes(spec, "floor-0");
    const cut = floorBoxes(spec, "floor-0", WALL_CUT_HEIGHT);
    const top = (boxes: { center: number[]; size: number[] }[]) => Math.max(...boxes.map((b) => b.center[1] + b.size[1] / 2));
    expect(top(full.wall!)).toBeCloseTo(2.8, 6);
    expect(top(cut.wall!)).toBeLessThanOrEqual(WALL_CUT_HEIGHT + 1e-9);
    expect(cut.glass).toBeUndefined();
    // Furniture and slabs are unchanged.
    expect(cut.wood?.length).toBe(full.wood?.length);
  });
});

describe("hotspot and tour data", () => {
  it("sample hotspots are labelled as sample notes", () => {
    expect(spec.hotspots.length).toBeGreaterThanOrEqual(3);
    for (const h of spec.hotspots) {
      expect(h.body.en).toMatch(/^Sample note\./);
      expect(h.body.ms).toMatch(/^Nota contoh\./);
    }
  });

  it("validator catches broken hotspots and tours", () => {
    const s = clone();
    s.hotspots[0].roomId = "nope";
    s.hotspots[1].position = [5.3, 9, 6]; // above the ceiling
    s.tours[0].steps[1].presetId = "nope";
    s.tours[0].steps[2].dwellMs = 200;
    s.defaultPresets.dollhouse = "nope";
    const errors = validateSpec(s).join("\n");
    expect(errors).toMatch(/Hotspot "entrance" is in unknown room/);
    expect(errors).toMatch(/Hotspot "staircase" is not between its floor and ceiling/);
    expect(errors).toMatch(/step 2 uses unknown camera preset/);
    expect(errors).toMatch(/step 3 is too short/);
    expect(errors).toMatch(/Default camera preset "nope"/);
  });
});

describe("store: dollhouse, walls, hotspots", () => {
  it("dollhouse frames the whole house and keeps a highlighted room without moving", () => {
    const store = createViewerStore(spec);
    store.getState().selectRoom("kitchen");
    store.getState().setMode("dollhouse");
    expect(store.getState()).toMatchObject({ mode: "dollhouse", activeFloorId: ALL_FLOORS, selectedRoomId: "kitchen" });
    expect(store.getState().camera.presetId).toBe("dollhouse");
    const nonce = store.getState().camera.nonce;
    store.getState().selectRoom("bed-2");
    expect(store.getState()).toMatchObject({ mode: "dollhouse", selectedRoomId: "bed-2" });
    expect(store.getState().camera.nonce).toBe(nonce);
    store.getState().resetCamera();
    expect(store.getState().camera.presetId).toBe("dollhouse");
  });

  it("choosing a floor in dollhouse looks inside that floor", () => {
    const store = createViewerStore(spec);
    store.getState().setMode("dollhouse");
    store.getState().selectFloor("floor-1");
    expect(store.getState()).toMatchObject({ mode: "interior", activeFloorId: "floor-1", roofVisible: false });
    expect(store.getState().camera.presetId).toBe("floor-1");
  });

  it("walls toggle and hotspots open, close and ignore unknown ids", () => {
    const store = createViewerStore(spec);
    store.getState().toggleWalls();
    expect(store.getState().wallsCut).toBe(true);
    store.getState().openHotspot("kitchen-counter");
    expect(store.getState().activeHotspotId).toBe("kitchen-counter");
    store.getState().openHotspot("nope");
    expect(store.getState().activeHotspotId).toBe("kitchen-counter");
    store.getState().openHotspot(null);
    expect(store.getState().activeHotspotId).toBeNull();
  });
});

describe("guided tour sequencing", () => {
  const tour = spec.tours[0];

  it("start applies the first step and plays", () => {
    const store = createViewerStore(spec);
    store.getState().startTour(tour.id);
    expect(store.getState().tour).toEqual({ id: tour.id, step: 0, playing: true });
    expect(store.getState()).toMatchObject({ mode: "exterior", roofVisible: true });
    expect(store.getState().camera.presetId).toBe(tour.steps[0].presetId);
  });

  it("next and previous move one step and apply room, floor and camera", () => {
    const store = createViewerStore(spec);
    store.getState().startTour(tour.id);
    store.getState().nextStep();
    expect(store.getState().tour?.step).toBe(1);
    expect(store.getState()).toMatchObject({ mode: "interior", selectedRoomId: "living", activeFloorId: "floor-0" });
    store.getState().nextStep();
    store.getState().nextStep();
    expect(store.getState()).toMatchObject({ selectedRoomId: "master", activeFloorId: "floor-1" });
    store.getState().prevStep();
    expect(store.getState()).toMatchObject({ selectedRoomId: "kitchen", activeFloorId: "floor-0" });
    expect(store.getState().camera.presetId).toBe("room-kitchen");
  });

  it("stays in range: no previous before the first or next after the last", () => {
    const store = createViewerStore(spec);
    store.getState().startTour(tour.id);
    store.getState().prevStep();
    expect(store.getState().tour?.step).toBe(0);
    for (let i = 0; i < 10; i++) store.getState().nextStep();
    expect(store.getState().tour?.step).toBe(tour.steps.length - 1);
    expect(store.getState().mode).toBe("dollhouse");
  });

  it("the timer advances while playing and pauses on the last step", () => {
    const store = createViewerStore(spec);
    store.getState().startTour(tour.id);
    for (let i = 1; i < tour.steps.length; i++) {
      store.getState().advanceTour();
      expect(store.getState().tour).toMatchObject({ step: i, playing: true });
    }
    store.getState().advanceTour();
    expect(store.getState().tour).toMatchObject({ step: tour.steps.length - 1, playing: false });
  });

  it("pause stops the timer; user changes pause; stop ends the tour", () => {
    const store = createViewerStore(spec);
    store.getState().startTour(tour.id);
    store.getState().pauseTour();
    store.getState().advanceTour();
    expect(store.getState().tour).toMatchObject({ step: 0, playing: false });
    store.getState().playTour();
    store.getState().toggleRoof();
    expect(store.getState().tour?.playing).toBe(false);
    store.getState().stopTour();
    expect(store.getState().tour).toBeNull();
    store.getState().startTour("nope");
    expect(store.getState().tour).toBeNull();
  });
});

describe("camera transitions", () => {
  it("eases from 0 to 1 and ends exactly at the target", () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
    expect(transitionProgress(1000, 1000)).toMatchObject({ k: 0, done: false });
    expect(transitionProgress(1000, 5000)).toMatchObject({ k: 1, eased: 1, done: true });
    expect(transitionProgress(0, 0, 0).done).toBe(true);
    expect(lerp3([0, 0, 0], [10, 20, 30], 1)).toEqual([10, 20, 30]);
  });
});

describe("GLB test model", () => {
  const bytes = new Uint8Array(readFileSync(resolve(__dirname, "../public/models/sample-terrace.glb")));
  const glb = readGlb(bytes);

  it("has every node the spec needs and stays within budget", () => {
    expect(validateSpec(glbSpec)).toEqual([]);
    expect(validateGlb(glbSpec, glb)).toEqual([]);
    expect(glb.triangles).toBeGreaterThan(1000);
    expect(glb.bytes).toBeLessThan(1024 * 1024);
  });

  it("reports missing nodes and rejects non-GLB data", () => {
    const errors = validateGlb(glbSpec, { ...glb, nodeNames: glb.nodeNames.filter((n) => n !== "ROOF" && n !== "ROOM_kitchen") });
    expect(errors).toEqual(['GLB is missing node "ROOM_kitchen"', 'GLB is missing node "ROOF"']);
    expect(() => readGlb(new Uint8Array(32))).toThrow(/Not a GLB/);
  });

  it("maps node names to floor levels", () => {
    expect(nodeFloorLevel("FLOOR_1_WALLS")).toBe(1);
    expect(nodeFloorLevel("STAIRS_0")).toBe(0);
    expect(nodeFloorLevel("ROOF")).toBeNull();
    expect(requiredGlbNodes(glbSpec)).toContain("ROOM_bed-3");
  });
});

describe("GLB adapter state mapping", () => {
  /** A tiny stand-in scene with the naming convention, enough to test the mapping. */
  function fakeScene() {
    const root = new Group();
    const named = (name: string, mesh = false) => {
      const o = mesh ? new Mesh(new PlaneGeometry(), new MeshStandardMaterial()) : new Group();
      o.name = name;
      root.add(o);
      return o;
    };
    for (const n of requiredGlbNodes(spec)) named(n, n.startsWith("ROOM_"));
    named("FLOOR_0_FURNITURE");
    // three.js names the meshes inside a multi-material node like this.
    const part = new Mesh(new PlaneGeometry(), new MeshStandardMaterial());
    part.name = "FLOOR_1_WALLS_1";
    root.getObjectByName("FLOOR_1_WALLS")!.add(part);
    return root;
  }

  it("hides upper floors, offsets dollhouse floors, hides walls on cut-away and highlights the room", () => {
    const scene = fakeScene();
    const index = indexGlb(scene, spec, false);
    expect(index.missing).toEqual([]);

    applyGlbState(index, spec, vis({ mode: "interior", activeFloorId: "floor-0", wallsCut: true }), "kitchen");
    const node = (n: string) => scene.getObjectByName(n)!;
    expect(node("FLOOR_1_SLAB").visible).toBe(false);
    expect(node("FLOOR_1_SLAB").layers.isEnabled(0)).toBe(false);
    expect(node("FLOOR_0_WALLS").visible).toBe(false);
    expect(node("FLOOR_0_SLAB").visible).toBe(true);
    expect(node("ROOF").visible).toBe(false);
    const kitchen = (node("ROOM_kitchen") as Mesh).material as MeshStandardMaterial;
    const living = (node("ROOM_living") as Mesh).material as MeshStandardMaterial;
    expect(kitchen.color.getHexString()).toBe(ROOM_COLORS.selected.slice(1));
    expect(living.color.getHexString()).toBe(ROOM_COLORS.base.slice(1));

    applyGlbState(index, spec, vis({ mode: "dollhouse" }), null);
    expect(node("FLOOR_1_SLAB").visible).toBe(true);
    expect(node("FLOOR_1_SLAB").position.x).toBe(-(spec.footprint.w + DOLLHOUSE_GAP));
    // Offset applied once: the part inside the walls node stays at its local position.
    expect(node("FLOOR_1_WALLS").position.x).toBe(-(spec.footprint.w + DOLLHOUSE_GAP));
    expect(node("FLOOR_1_WALLS_1").position.x).toBe(0);
    expect(node("FLOOR_0_WALLS").visible).toBe(true);
  });

  it("finds the room behind a click and lets furniture clicks through", () => {
    const scene = fakeScene();
    expect(roomOf(scene.getObjectByName("ROOM_bed-2")!)).toBe("bed-2");
    expect(roomOf(scene.getObjectByName("FLOOR_0_WALLS")!)).toBeNull();
    expect(passesClicks(scene.getObjectByName("FLOOR_0_FURNITURE")!)).toBe(true);
    expect(passesClicks(scene.getObjectByName("FLOOR_0_WALLS")!)).toBe(false);
  });
});
