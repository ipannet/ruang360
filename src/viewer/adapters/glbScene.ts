import { Color, Mesh, MeshStandardMaterial, type Material, type Object3D } from "three";
import { nodeFloorLevel, requiredGlbNodes } from "../spec/glb";
import type { PropertyModelSpec } from "../spec/types";
import type { Visibility } from "../spec/visibility";
import { ROOM_COLORS } from "../procedural/palette";

/** Named parts of a loaded GLB, resolved once per model. */
export type GlbIndex = {
  /** Top-level nodes per floor level (slab, walls, furniture, stairs, room proxies). */
  byLevel: Map<number, Object3D[]>;
  walls: Map<number, Object3D>;
  rooms: Map<string, Mesh>;
  roof?: Object3D;
  missing: string[];
};

/** Prepares a cloned GLB scene: indexes nodes by name and gives every room its own material. */
export function indexGlb(scene: Object3D, spec: PropertyModelSpec, shadows: boolean): GlbIndex {
  const nodes = new Map<string, Object3D>();
  scene.traverse((o) => {
    if (o.name) nodes.set(o.name, o);
    if ((o as Mesh).isMesh) {
      o.castShadow = shadows;
      o.receiveShadow = shadows;
    }
  });
  const levelOfRoom = new Map(spec.rooms.map((r) => [r.id, spec.floors.find((f) => f.id === r.floorId)?.level ?? 0]));
  const byLevel = new Map<number, Object3D[]>();
  const walls = new Map<number, Object3D>();
  const rooms = new Map<string, Mesh>();
  const add = (level: number, o: Object3D) => {
    if (!byLevel.has(level)) byLevel.set(level, []);
    byLevel.get(level)!.push(o);
    o.userData.basePosition = o.position.clone();
  };

  // Only the outermost node of each part is indexed. three.js names the meshes inside a
  // multi-material node after it (FLOOR_1_WALLS → FLOOR_1_WALLS_1, _2); those must not
  // be indexed again or the dollhouse offset would be applied twice.
  const indexed = new Set<Object3D>();
  const insideIndexed = (o: Object3D) => {
    for (let p = o.parent; p; p = p.parent) if (indexed.has(p)) return true;
    return false;
  };
  const ordered: [string, Object3D][] = [];
  scene.traverse((o) => {
    if (o.name) ordered.push([o.name, o]);
  });

  for (const [name, o] of ordered) {
    if (insideIndexed(o)) continue;
    if (name.startsWith("ROOM_")) {
      const id = name.slice(5);
      const level = levelOfRoom.get(id);
      if (level === undefined) continue;
      add(level, o);
      indexed.add(o);
      const mesh = findMesh(o);
      if (mesh) {
        // Own material per room so one room can be highlighted.
        mesh.material = (mesh.material as Material).clone();
        rooms.set(id, mesh);
      }
      continue;
    }
    const level = nodeFloorLevel(name);
    if (level === null) continue;
    add(level, o);
    indexed.add(o);
    if (name === `FLOOR_${level}_WALLS`) walls.set(level, o);
  }
  const roof = nodes.get("ROOF");
  if (roof) roof.userData.basePosition = roof.position.clone();
  const missing = requiredGlbNodes(spec).filter((n) => !nodes.has(n));
  return { byLevel, walls, rooms, roof, missing };
}

function findMesh(o: Object3D): Mesh | undefined {
  if ((o as Mesh).isMesh) return o as Mesh;
  let found: Mesh | undefined;
  o.traverse((c) => {
    if (!found && (c as Mesh).isMesh) found = c as Mesh;
  });
  return found;
}

/**
 * Shows or hides a part. Hidden parts also move to layer 1, which the camera and
 * raycasters ignore, because three.js raycasts invisible objects too (that would
 * block clicks and hide hotspots behind floors that are not shown).
 */
function setShown(o: Object3D, shown: boolean) {
  o.visible = shown;
  o.traverse((c) => c.layers.set(shown ? 0 : 1));
}

/** Applies viewer state to the GLB: floor visibility and offsets, walls, roof, room highlight. */
export function applyGlbState(index: GlbIndex, spec: PropertyModelSpec, visibility: Visibility, selectedRoomId: string | null) {
  for (const floor of spec.floors) {
    const visible = visibility.floors[floor.id];
    const [ox, oy, oz] = visibility.offsets[floor.id];
    for (const o of index.byLevel.get(floor.level) ?? []) {
      setShown(o, visible);
      const base = o.userData.basePosition;
      o.position.set(base.x + ox, base.y + oy, base.z + oz);
    }
    // A GLB cannot be cut down like generated walls, so cut-away hides the walls instead.
    const walls = index.walls.get(floor.level);
    if (walls) setShown(walls, visible && !visibility.wallsCut);
  }
  if (index.roof) setShown(index.roof, visibility.roof);
  for (const [id, mesh] of index.rooms) {
    const m = mesh.material as MeshStandardMaterial;
    m.color = new Color(id === selectedRoomId ? ROOM_COLORS.selected : ROOM_COLORS.base);
  }
}

/** The room a clicked object belongs to, if any. */
export function roomOf(o: Object3D | null): string | null {
  for (let n: Object3D | null = o; n; n = n.parent) if (n.name.startsWith("ROOM_")) return n.name.slice(5);
  return null;
}

/** Furniture lets clicks through to the room floor underneath, like the procedural house. */
export function passesClicks(o: Object3D | null): boolean {
  for (let n: Object3D | null = o; n; n = n.parent) if (n.name.endsWith("_FURNITURE")) return true;
  return false;
}

/** True when the object and all its parents are visible (three.js raycasts hidden objects too). */
export function isShown(o: Object3D | null): boolean {
  for (let n: Object3D | null = o; n; n = n.parent) if (!n.visible) return false;
  return true;
}
