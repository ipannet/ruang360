import type { CameraPreset, HotspotDef, OpeningDef, PropertyModelSpec, Rect, RoomDef, TourDef, WallDef } from "@/viewer/spec/types";

/**
 * SAMPLE, ILLUSTRATIVE MODEL of a generic double-storey terrace house.
 * It is not based on any real property and its dimensions are not
 * measurements. Plot: 6 m wide (x) by 14 m deep (z), front at z = 0.
 */

const EXT = 0.2;
const INT = 0.1;

const door = (at: number, width = 0.9, height = 2.1): OpeningDef => ({ kind: "door", at, width, height, sill: 0 });
const win = (at: number, width: number, height = 1.4, sill = 0.9): OpeningDef => ({ kind: "window", at, width, height, sill });

const wall = (
  id: string,
  floorId: string,
  from: [number, number],
  to: [number, number],
  exterior: boolean,
  openings: OpeningDef[] = [],
): WallDef => ({ id, floorId, from, to, thickness: exterior ? EXT : INT, exterior, openings });

const room = (id: string, floorId: string, type: RoomDef["type"], bounds: Rect): RoomDef => ({
  id,
  floorId,
  type,
  bounds,
  cameraPresetId: `room-${id}`,
});

const G = "floor-0";
const U = "floor-1";
const ELEVATION: Record<string, number> = { [G]: 0, [U]: 3 };

const rooms: RoomDef[] = [
  room("living", G, "living", { x: 0, z: 0, w: 6, d: 4.5 }),
  room("dining", G, "dining", { x: 0, z: 4.5, w: 6, d: 3.5 }),
  room("kitchen", G, "kitchen", { x: 0, z: 8, w: 6, d: 3.5 }),
  room("bath-ground", G, "bathroom", { x: 0, z: 11.5, w: 3, d: 2.5 }),
  room("utility", G, "utility", { x: 3, z: 11.5, w: 3, d: 2.5 }),
  room("master", U, "bedroom", { x: 0, z: 0, w: 6, d: 4.5 }),
  room("bath-master", U, "bathroom", { x: 0, z: 4.5, w: 3, d: 3.5 }),
  room("bath-upper", U, "bathroom", { x: 0, z: 8, w: 2, d: 2 }),
  room("bed-2", U, "bedroom", { x: 0, z: 10, w: 3, d: 4 }),
  room("bed-3", U, "bedroom", { x: 3, z: 10, w: 3, d: 4 }),
];

/** Looks down into a room from the front, slightly to the right. */
function roomPreset(r: RoomDef): CameraPreset {
  const cx = r.bounds.x + r.bounds.w / 2;
  const cz = r.bounds.z + r.bounds.d / 2;
  const y = ELEVATION[r.floorId];
  return {
    id: r.cameraPresetId,
    label: { en: r.id, ms: r.id },
    position: [cx + 2, y + 11, cz - 4],
    target: [cx, y + 0.5, cz],
  };
}

/** Sample notes only. They describe what a real listing would say here; none of it is real information. */
const hotspots: HotspotDef[] = [
  {
    id: "entrance",
    roomId: "living",
    position: [1.2, 1.3, 0.5],
    title: { en: "Main entrance", ms: "Pintu masuk utama" },
    body: {
      en: "Sample note. A real listing would describe the entrance here, such as the door and grille type.",
      ms: "Nota contoh. Iklan sebenar akan menerangkan pintu masuk di sini, seperti jenis pintu dan gril.",
    },
  },
  {
    id: "staircase",
    roomId: "dining",
    position: [5.3, 1.6, 6.0],
    title: { en: "Staircase", ms: "Tangga" },
    body: {
      en: "Sample note. A real listing would describe the staircase here, such as its finish and railing.",
      ms: "Nota contoh. Iklan sebenar akan menerangkan tangga di sini, seperti kemasan dan pemegangnya.",
    },
  },
  {
    id: "kitchen-counter",
    roomId: "kitchen",
    position: [0.8, 1.3, 9.75],
    title: { en: "Kitchen counter", ms: "Kabinet dapur" },
    body: {
      en: "Sample note. A real listing would describe the kitchen fittings here, such as cabinets and hob.",
      ms: "Nota contoh. Iklan sebenar akan menerangkan kelengkapan dapur di sini, seperti kabinet dan dapur memasak.",
    },
  },
  {
    id: "wardrobe",
    roomId: "master",
    position: [0.9, 4.6, 1.4],
    title: { en: "Built-in wardrobe", ms: "Almari terbina dalam" },
    body: {
      en: "Sample note. A real listing would say here whether the wardrobe is included in the sale.",
      ms: "Nota contoh. Iklan sebenar akan menyatakan di sini sama ada almari termasuk dalam jualan.",
    },
  },
];

const tours: TourDef[] = [
  {
    id: "quick-tour",
    title: { en: "Quick tour", ms: "Lawatan ringkas" },
    steps: [
      {
        presetId: "exterior",
        mode: "exterior",
        caption: {
          en: "The front of the sample house. This is an illustrative model, not a real property.",
          ms: "Bahagian hadapan rumah contoh. Ini model ilustrasi, bukan hartanah sebenar.",
        },
        dwellMs: 5000,
      },
      {
        presetId: "room-living",
        mode: "interior",
        roomId: "living",
        caption: { en: "The living room is at the front of the ground floor.", ms: "Ruang tamu terletak di hadapan tingkat bawah." },
        dwellMs: 5000,
      },
      {
        presetId: "room-kitchen",
        mode: "interior",
        roomId: "kitchen",
        caption: {
          en: "The kitchen is behind the dining area, with the bathroom and utility area at the back.",
          ms: "Dapur terletak di belakang ruang makan, dengan bilik air dan ruang utiliti di belakang.",
        },
        dwellMs: 5000,
      },
      {
        presetId: "room-master",
        mode: "interior",
        roomId: "master",
        caption: {
          en: "Upstairs, the master bedroom faces the front, with its own bathroom behind it.",
          ms: "Di tingkat atas, bilik tidur utama menghadap ke hadapan, dengan bilik air sendiri di belakangnya.",
        },
        dwellMs: 5000,
      },
      {
        presetId: "dollhouse",
        mode: "dollhouse",
        caption: {
          en: "Both floors side by side. Use the floor plan below to explore any room.",
          ms: "Kedua-dua tingkat bersebelahan. Guna pelan lantai di bawah untuk meneroka mana-mana bilik.",
        },
        dwellMs: 6000,
      },
    ],
  },
];

export const sampleTerraceSpec: PropertyModelSpec = {
  id: "sample-terrace-v1",
  units: "m",
  source: "procedural",
  isIllustrative: true,
  footprint: { x: 0, z: 0, w: 6, d: 14 },
  floors: [
    {
      id: G,
      level: 0,
      label: { en: "Ground floor", ms: "Tingkat bawah" },
      elevation: 0,
      wallHeight: 2.8,
      slabs: [{ x: 0, z: 0, w: 6, d: 14 }],
      cameraPresetId: "floor-0",
    },
    {
      id: U,
      level: 1,
      label: { en: "Upper floor", ms: "Tingkat atas" },
      elevation: 3,
      wallHeight: 2.8,
      // Gap at x 4.6–6, z 4.5–8 is the stairwell.
      slabs: [
        { x: 0, z: 0, w: 6, d: 4.5 },
        { x: 0, z: 4.5, w: 4.6, d: 3.5 },
        { x: 0, z: 8, w: 6, d: 6 },
      ],
      cameraPresetId: "floor-1",
    },
  ],
  rooms,
  walls: [
    // Ground floor
    wall("g-front", G, [0, 0], [6, 0], true, [door(1.2, 1.0), win(4.0, 2.0, 1.4, 0.8)]),
    wall("g-back", G, [0, 14], [6, 14], true, [win(1.5, 0.6, 0.6, 1.6), door(4.5)]),
    wall("g-left", G, [0, 0], [0, 14], true),
    wall("g-right", G, [6, 0], [6, 14], true),
    // Wide opening in line with the front door (clear of the sofa), and one at the foot of the stairs.
    wall("g-living-dining", G, [0, 4.5], [6, 4.5], false, [door(1.3, 2.0, 2.4), door(5.3, 1.2, 2.4)]),
    wall("g-dining-kitchen", G, [0, 8], [6, 8], false, [door(2.0, 1.4)]),
    wall("g-kitchen-back", G, [0, 11.5], [6, 11.5], false, [door(1.5, 0.8), door(4.5)]),
    wall("g-bath-utility", G, [3, 11.5], [3, 14], false),
    // Upper floor
    wall("u-front", U, [0, 0], [6, 0], true, [win(1.5, 1.4), win(4.5, 1.4)]),
    wall("u-back", U, [0, 14], [6, 14], true, [win(1.5, 1.2, 1.3), win(4.5, 1.2, 1.3)]),
    wall("u-left", U, [0, 0], [0, 14], true),
    wall("u-right", U, [6, 0], [6, 14], true),
    wall("u-master", U, [0, 4.5], [6, 4.5], false, [door(3.8)]),
    wall("u-bath-master", U, [3, 4.5], [3, 8], false, [door(1.7, 0.8)]),
    wall("u-baths", U, [0, 8], [3, 8], false),
    wall("u-bath-upper", U, [2, 8], [2, 10], false, [door(1.0, 0.8)]),
    wall("u-bedrooms", U, [0, 10], [6, 10], false, [door(2.5, 0.8), door(3.9, 0.8)]),
    wall("u-bed-2-3", U, [3, 10], [3, 14], false),
  ],
  stairs: [{ id: "main-stair", fromFloorId: G, toFloorId: U, bounds: { x: 4.7, z: 4.7, w: 1.2, d: 3.3 }, steps: 16 }],
  furniture: [
    { id: "sofa", roomId: "living", kind: "sofa", position: [3, 3.6], size: [2.2, 0.9, 0.8] },
    { id: "coffee-table", roomId: "living", kind: "coffee-table", position: [3, 2.4], size: [1.0, 0.6, 0.4] },
    { id: "tv", roomId: "living", kind: "tv-unit", position: [3, 0.45], size: [1.8, 0.4, 0.5] },
    { id: "dining-set", roomId: "dining", kind: "dining-set", position: [2.3, 6.2], size: [1.6, 0.9, 0.75] },
    { id: "counter-side", roomId: "kitchen", kind: "counter", position: [0.45, 9.75], size: [3.0, 0.6, 0.9], quarterTurns: 1 },
    { id: "counter-back", roomId: "kitchen", kind: "counter", position: [3, 11.1], size: [1.8, 0.6, 0.9] },
    { id: "fridge", roomId: "kitchen", kind: "fridge", position: [5.5, 8.5], size: [0.7, 0.7, 1.8] },
    { id: "wc-ground", roomId: "bath-ground", kind: "toilet", position: [0.5, 13.3], size: [0.4, 0.65, 0.75], quarterTurns: 3 },
    { id: "basin-ground", roomId: "bath-ground", kind: "vanity", position: [2.3, 13.6], size: [0.8, 0.45, 0.85] },
    { id: "washer", roomId: "utility", kind: "washer", position: [5.5, 12.4], size: [0.6, 0.6, 0.85] },
    { id: "bed-master", roomId: "master", kind: "bed", position: [2.0, 3.3], size: [1.8, 2.1, 0.5] },
    { id: "wardrobe-master", roomId: "master", kind: "wardrobe", position: [0.45, 1.4], size: [1.8, 0.6, 2.1], quarterTurns: 1 },
    { id: "shower-master", roomId: "bath-master", kind: "shower", position: [0.6, 5.1], size: [0.9, 0.9, 0.08] },
    { id: "wc-master", roomId: "bath-master", kind: "toilet", position: [0.5, 7.3], size: [0.4, 0.65, 0.75], quarterTurns: 3 },
    { id: "basin-master", roomId: "bath-master", kind: "vanity", position: [1.8, 7.65], size: [0.8, 0.45, 0.85] },
    { id: "wc-upper", roomId: "bath-upper", kind: "toilet", position: [0.5, 9.5], size: [0.4, 0.65, 0.75], quarterTurns: 3 },
    { id: "basin-upper", roomId: "bath-upper", kind: "vanity", position: [0.35, 8.5], size: [0.8, 0.45, 0.85], quarterTurns: 1 },
    { id: "bed-2", roomId: "bed-2", kind: "bed", position: [1.3, 12.9], size: [1.5, 2.0, 0.5] },
    { id: "wardrobe-2", roomId: "bed-2", kind: "wardrobe", position: [0.4, 10.9], size: [1.2, 0.6, 2.1], quarterTurns: 1 },
    { id: "bed-3", roomId: "bed-3", kind: "bed", position: [4.7, 12.9], size: [1.5, 2.0, 0.5] },
  ],
  roof: { type: "gable", ridgeAxis: "x", onFloorId: U, rise: 1.8, overhang: 0.5 },
  cameraPresets: [
    { id: "exterior", label: { en: "Exterior", ms: "Luaran" }, position: [-6.5, 6, -9.5], target: [3, 2.6, 7] },
    { id: "interior", label: { en: "Interior", ms: "Dalaman" }, position: [12, 14, 1], target: [3, 1, 7] },
    // Dollhouse view lays the floors side by side towards -x (see DOLLHOUSE_GAP): x from -9 to 6, centre -1.5.
    { id: "dollhouse", label: { en: "Dollhouse", ms: "Rumah anak patung" }, position: [-1.5, 19, -8], target: [-1.5, 0, 6.5] },
    { id: "floor-0", label: { en: "Ground floor", ms: "Tingkat bawah" }, position: [12, 12, 1], target: [3, 0, 7] },
    { id: "floor-1", label: { en: "Upper floor", ms: "Tingkat atas" }, position: [12, 15, 1], target: [3, 3, 7] },
    ...rooms.map(roomPreset),
  ],
  defaultPresets: { exterior: "exterior", interior: "interior", dollhouse: "dollhouse" },
  hotspots,
  tours,
  // Starts just inside the front door, facing into the house.
  walkable: { start: { floorId: G, position: [1.2, 0.9], heading: 0 }, eyeHeight: 1.6, radius: 0.25, maxStep: 0.35 },
};
