// Builds public/models/sample-terrace.glb: a small TEST model of the illustrative
// sample terrace house, used to prove the GLB adapter. It is generated from the
// same spec and layout code as the procedural house and follows the node naming
// and orientation rules in docs/ASSET_PIPELINE.md (metres, Y-up, front towards -Z,
// origin at ground-level centre of the footprint).
//
// Run: node scripts/build-test-glb.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const jiti = createJiti(import.meta.url, { alias: { "@": resolve(root, "src") } });
const { sampleTerraceSpec: spec } = await jiti.import(resolve(root, "src/data/specs/sample-terrace.ts"));
const { floorBoxes, roofShape } = await jiti.import(resolve(root, "src/viewer/procedural/layout.ts"));
const { SCENE_COLORS, ROOM_COLORS } = await jiti.import(resolve(root, "src/viewer/procedural/palette.ts"));

const { x: fx, z: fz, w: fw, d: fd } = spec.footprint;
const OX = fx + fw / 2;
const OZ = fz + fd / 2;

// ---------- geometry helpers ----------
const FACES = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
];

function boxGeometry({ center, size }) {
  const [cx, cy, cz] = [center[0] - OX, center[1], center[2] - OZ];
  const h = size.map((s) => s / 2);
  const positions = [];
  const normals = [];
  const indices = [];
  for (const { n, u, v } of FACES) {
    const base = positions.length / 3;
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      for (let i = 0; i < 3; i++) positions.push([cx, cy, cz][i] + (n[i] + su * u[i] + sv * v[i]) * h[i]);
      normals.push(...n);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { positions, normals, indices };
}

function planeGeometry(x0, z0, x1, z1, y) {
  const p = [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]].flatMap(([x, yy, z]) => [x - OX, yy, z - OZ]);
  return { positions: p, normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], indices: [0, 1, 2, 0, 2, 3] };
}

/** Non-indexed triangles with flat normals. */
function triangles(points) {
  const positions = [];
  const normals = [];
  for (let i = 0; i < points.length; i += 3) {
    const [a, b, c] = [points[i], points[i + 1], points[i + 2]];
    const u = b.map((v, k) => v - a[k]);
    const w = c.map((v, k) => v - a[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const len = Math.hypot(...n) || 1;
    for (const p of [a, b, c]) {
      positions.push(p[0] - OX, p[1], p[2] - OZ);
      normals.push(...n.map((v) => v / len));
    }
  }
  return { positions, normals, indices: positions.map((_, i) => i).slice(0, positions.length / 3) };
}

function merge(parts) {
  const out = { positions: [], normals: [], indices: [] };
  for (const g of parts) {
    const base = out.positions.length / 3;
    out.positions.push(...g.positions);
    out.normals.push(...g.normals);
    out.indices.push(...g.indices.map((i) => i + base));
  }
  return out;
}

// ---------- glTF document ----------
const doc = {
  asset: { version: "2.0", generator: "Ruang360 test GLB generator (illustrative sample)" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ name: "SAMPLE_TERRACE", children: [] }],
  meshes: [],
  materials: [],
  accessors: [],
  bufferViews: [],
  buffers: [{ byteLength: 0 }],
};
const chunks = [];
let byteLength = 0;

function addView(typed, target) {
  const pad = (4 - (byteLength % 4)) % 4;
  if (pad) chunks.push(new Uint8Array(pad));
  byteLength += pad;
  doc.bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: typed.byteLength, target });
  chunks.push(new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength));
  byteLength += typed.byteLength;
  return doc.bufferViews.length - 1;
}

function addPrimitive(geometry, material) {
  const pos = new Float32Array(geometry.positions);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) {
    min[i % 3] = Math.min(min[i % 3], pos[i]);
    max[i % 3] = Math.max(max[i % 3], pos[i]);
  }
  const accessor = (view, componentType, count, type, extra = {}) => {
    doc.accessors.push({ bufferView: view, componentType, count, type, ...extra });
    return doc.accessors.length - 1;
  };
  const POSITION = accessor(addView(pos, 34962), 5126, pos.length / 3, "VEC3", { min, max });
  const NORMAL = accessor(addView(new Float32Array(geometry.normals), 34962), 5126, pos.length / 3, "VEC3");
  const indices = accessor(addView(new Uint32Array(geometry.indices), 34963), 5125, geometry.indices.length, "SCALAR");
  return { attributes: { POSITION, NORMAL }, indices, material };
}

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const materialIds = new Map();
function material(name, hex, opacity = 1) {
  if (materialIds.has(name)) return materialIds.get(name);
  const rgb = [1, 3, 5].map((i) => srgbToLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
  doc.materials.push({
    name,
    pbrMetallicRoughness: { baseColorFactor: [...rgb, opacity], metallicFactor: 0, roughnessFactor: name === "glass" ? 0.1 : 0.85 },
    ...(opacity < 1 ? { alphaMode: "BLEND" } : {}),
    ...(name === "roof" ? { doubleSided: true } : {}),
  });
  materialIds.set(name, doc.materials.length - 1);
  return doc.materials.length - 1;
}

function addNode(name, primitives) {
  if (primitives.length === 0) return;
  doc.meshes.push({ name, primitives });
  doc.nodes.push({ name, mesh: doc.meshes.length - 1 });
  doc.nodes[0].children.push(doc.nodes.length - 1);
}

const NODE_FOR = { slab: "SLAB", wall: "WALLS", glass: "WALLS", stair: "STAIRS" };
let triangleCount = 0;
const prim = (boxes, key) => {
  const g = merge(boxes.map(boxGeometry));
  triangleCount += g.indices.length / 3;
  return addPrimitive(g, material(key, SCENE_COLORS[key], key === "glass" ? 0.35 : 1));
};

for (const floor of [...spec.floors].sort((a, b) => a.level - b.level)) {
  const n = floor.level;
  const groups = floorBoxes(spec, floor.id);
  const byNode = new Map();
  for (const [key, boxes] of Object.entries(groups)) {
    const node = NODE_FOR[key] === "STAIRS" ? `STAIRS_${n}` : `FLOOR_${n}_${NODE_FOR[key] ?? "FURNITURE"}`;
    if (!byNode.has(node)) byNode.set(node, []);
    byNode.get(node).push(prim(boxes, key));
  }
  for (const [name, primitives] of byNode) addNode(name, primitives);

  // Room proxies: thin floor planes used for selection, one node per room.
  for (const room of spec.rooms.filter((r) => r.floorId === floor.id)) {
    const { x, z, w, d } = room.bounds;
    const g = planeGeometry(x + 0.05, z + 0.05, x + w - 0.05, z + d - 0.05, floor.elevation + 0.004);
    triangleCount += 2;
    addNode(`ROOM_${room.id}`, [addPrimitive(g, material("room-floor", ROOM_COLORS.base))]);
  }
}

const r = roofShape(spec);
if (r) {
  const A = [r.x0, r.base, r.z0], B = [r.x0, r.base, r.z1], C = [r.x0, r.ridge, r.zm];
  const A2 = [r.x1, r.base, r.z0], B2 = [r.x1, r.base, r.z1], C2 = [r.x1, r.ridge, r.zm];
  const g = triangles([A, C2, A2, A, C, C2, B, B2, C2, B, C2, C, A, B, C, A2, C2, B2, A, A2, B2, A, B2, B]);
  triangleCount += 8;
  addNode("ROOF", [addPrimitive(g, material("roof", SCENE_COLORS.roof))]);
}

// ---------- write GLB ----------
doc.buffers[0].byteLength = byteLength;
const bin = new Uint8Array(byteLength + ((4 - (byteLength % 4)) % 4));
let offset = 0;
for (const c of chunks) {
  bin.set(c, offset);
  offset += c.byteLength;
}
let json = new TextEncoder().encode(JSON.stringify(doc));
const jsonPad = (4 - (json.byteLength % 4)) % 4;
json = new Uint8Array([...json, ...new Array(jsonPad).fill(0x20)]);

const total = 12 + 8 + json.byteLength + 8 + bin.byteLength;
const out = new Uint8Array(total);
const view = new DataView(out.buffer);
view.setUint32(0, 0x46546c67, true); // "glTF"
view.setUint32(4, 2, true);
view.setUint32(8, total, true);
view.setUint32(12, json.byteLength, true);
view.setUint32(16, 0x4e4f534a, true); // "JSON"
out.set(json, 20);
const binStart = 20 + json.byteLength;
view.setUint32(binStart, bin.byteLength, true);
view.setUint32(binStart + 4, 0x004e4942, true); // "BIN\0"
out.set(bin, binStart + 8);

const file = resolve(root, "public/models/sample-terrace.glb");
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, out);
console.log(`Wrote ${file}: ${(total / 1024).toFixed(1)} KB, ${triangleCount} triangles, ${doc.nodes.length - 1} nodes`);
