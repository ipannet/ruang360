import type { PropertyModelSpec } from "./types";

/** Budgets from docs/ASSET_PIPELINE.md. */
export const GLB_LIMITS = { maxTriangles: 150_000, targetBytes: 8 * 1024 * 1024, maxBytes: 15 * 1024 * 1024 };

export type GlbSummary = { nodeNames: string[]; triangles: number; bytes: number };

type GltfJson = {
  nodes?: { name?: string; mesh?: number }[];
  meshes?: { primitives: { indices?: number; attributes: Record<string, number>; mode?: number }[] }[];
  accessors?: { count: number }[];
};

/** Reads node names and triangle count from a binary glTF (GLB) file without a 3D library. */
export function readGlb(bytes: Uint8Array): GlbSummary {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error("Not a GLB file (bad magic)");
  if (view.getUint32(4, true) !== 2) throw new Error("Only glTF 2.0 GLB is supported");
  const jsonLength = view.getUint32(12, true);
  if (view.getUint32(16, true) !== 0x4e4f534a) throw new Error("GLB is missing its JSON chunk");
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength))) as GltfJson;

  let triangles = 0;
  for (const mesh of json.meshes ?? []) {
    for (const p of mesh.primitives) {
      if (p.mode !== undefined && p.mode !== 4) continue; // triangles only
      const count = p.indices !== undefined ? json.accessors?.[p.indices]?.count : json.accessors?.[p.attributes.POSITION]?.count;
      triangles += Math.floor((count ?? 0) / 3);
    }
  }
  return { nodeNames: (json.nodes ?? []).map((n) => n.name ?? ""), triangles, bytes: bytes.byteLength };
}

/** Node names the viewer needs for a spec (naming rules in ASSET_PIPELINE.md, section 3). */
export function requiredGlbNodes(spec: PropertyModelSpec): string[] {
  return [
    ...spec.floors.flatMap((f) => [`FLOOR_${f.level}_SLAB`, `FLOOR_${f.level}_WALLS`]),
    ...spec.rooms.map((r) => `ROOM_${r.id}`),
    ...(spec.roof ? ["ROOF"] : []),
  ];
}

/** Checks a GLB against its spec: required nodes present and budgets respected. */
export function validateGlb(spec: PropertyModelSpec, glb: GlbSummary): string[] {
  const names = new Set(glb.nodeNames);
  const errors = requiredGlbNodes(spec)
    .filter((n) => !names.has(n))
    .map((n) => `GLB is missing node "${n}"`);
  if (glb.triangles > GLB_LIMITS.maxTriangles) errors.push(`GLB has ${glb.triangles} triangles (limit ${GLB_LIMITS.maxTriangles})`);
  if (glb.bytes > GLB_LIMITS.maxBytes) errors.push(`GLB is ${(glb.bytes / 1048576).toFixed(1)} MB (hard limit 15 MB)`);
  return errors;
}

/** Floor level a node belongs to, from its name (FLOOR_1_WALLS, STAIRS_0), or null. */
export function nodeFloorLevel(name: string): number | null {
  const m = /^(?:FLOOR_(\d+)_|STAIRS_(\d+)$)/.exec(name);
  return m ? Number(m[1] ?? m[2]) : null;
}
