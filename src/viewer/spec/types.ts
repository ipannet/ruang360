import type { L10n } from "@/data/types";

/**
 * PropertyModelSpec: everything the 3D viewer knows about a model, as plain
 * data. No rendering code lives here. Units are metres. The x axis runs
 * across the frontage, z runs from the front (z = 0) to the back, y is up.
 */

export type Vec2 = [x: number, z: number];
export type Vec3 = [x: number, y: number, z: number];

/** Axis-aligned rectangle on the ground plane: x, z of one corner plus width (x) and depth (z). */
export type Rect = { x: number; z: number; w: number; d: number };

export type FloorDef = {
  id: string;
  /** 0 = ground. Used for ordering and "show floors up to" logic. */
  level: number;
  label: L10n;
  /** Height of the finished floor surface above ground, in metres. */
  elevation: number;
  /** Clear wall height on this floor. */
  wallHeight: number;
  /** Floor slab pieces (leave gaps for stairwells). */
  slabs: Rect[];
  /** Camera used when this floor is chosen in interior mode. */
  cameraPresetId: string;
};

export type RoomType = "living" | "dining" | "kitchen" | "bedroom" | "bathroom" | "utility" | "other";

export type RoomDef = {
  /** Same id as the RoomInfo on the Property, so the two can be linked. */
  id: string;
  floorId: string;
  type: RoomType;
  /** Footprint in the model. Model dimensions only: never a verified measurement. */
  bounds: Rect;
  cameraPresetId: string;
};

export type OpeningDef = {
  kind: "door" | "window";
  /** Distance from the wall's start point to the opening's centre. */
  at: number;
  width: number;
  height: number;
  /** Height of the bottom edge above the floor (0 for doors). */
  sill: number;
};

/** Straight wall along the x or z axis. */
export type WallDef = {
  id: string;
  floorId: string;
  from: Vec2;
  to: Vec2;
  thickness: number;
  exterior: boolean;
  openings: OpeningDef[];
};

export type StairDef = {
  id: string;
  fromFloorId: string;
  toFloorId: string;
  /** Footprint of the flight. The flight climbs towards +z. */
  bounds: Rect;
  steps: number;
};

export type FurnitureKind =
  | "sofa"
  | "coffee-table"
  | "tv-unit"
  | "dining-set"
  | "counter"
  | "fridge"
  | "bed"
  | "wardrobe"
  | "toilet"
  | "vanity"
  | "shower"
  | "washer";

export type FurnitureDef = {
  id: string;
  roomId: string;
  kind: FurnitureKind;
  /** Centre on the floor. */
  position: Vec2;
  /** Width (x), depth (z), height (y) before rotation. */
  size: Vec3;
  /** Rotation about the vertical axis in quarter turns (0–3). */
  quarterTurns?: 0 | 1 | 2 | 3;
};

export type RoofDef = {
  type: "gable";
  /** The ridge runs along this axis. */
  ridgeAxis: "x";
  /** Floor whose walls the roof sits on. */
  onFloorId: string;
  rise: number;
  overhang: number;
};

export type ViewerMode = "exterior" | "interior" | "dollhouse";

/** A point of interest inside a room. Text is shown in an info panel. */
export type HotspotDef = {
  id: string;
  roomId: string;
  /** Position in model space (absolute height, not relative to the floor). */
  position: Vec3;
  title: L10n;
  body: L10n;
};

export type TourStep = {
  presetId: string;
  mode: ViewerMode;
  /** Floor to show in interior mode; defaults to the room's floor or the ground floor. */
  floorId?: string;
  roomId?: string;
  caption: L10n;
  /** How long the step stays on screen while the tour plays. */
  dwellMs: number;
};

export type TourDef = { id: string; title: L10n; steps: TourStep[] };

/**
 * First-person walkthrough settings. Collision is derived from the spec's own
 * slabs, walls (door gaps let you through), stairs and furniture, so only the
 * walker and the start point are described here.
 */
export type WalkableDef = {
  start: {
    floorId: string;
    position: Vec2;
    /** Radians. 0 faces the back of the house (+z); positive turns towards +x. */
    heading: number;
  };
  /** Eye height above the floor, in metres. */
  eyeHeight: number;
  /** Radius of the walker's body, in metres. Keeps the camera clear of walls. */
  radius: number;
  /** Highest step that can be climbed or stepped down without the stairs. */
  maxStep: number;
};

export type CameraPreset = {
  id: string;
  label: L10n;
  position: Vec3;
  target: Vec3;
  fov?: number;
};

export type PropertyModelSpec = {
  id: string;
  units: "m";
  source: "procedural" | "glb";
  /** True for illustrative models. The viewer always shows a visible label when true. */
  isIllustrative: boolean;
  /**
   * GLB file for `source: "glb"`. Authored per docs/ASSET_PIPELINE.md: metres, Y-up,
   * front towards -Z, origin at the ground-level centre of `footprint`.
   */
  modelUrl?: string;
  /** Overall footprint, used for camera limits. */
  footprint: Rect;
  floors: FloorDef[];
  rooms: RoomDef[];
  walls: WallDef[];
  stairs: StairDef[];
  furniture: FurnitureDef[];
  roof?: RoofDef;
  cameraPresets: CameraPreset[];
  /** Preset used on load and by "Reset camera" in each mode. */
  defaultPresets: Record<ViewerMode, string>;
  hotspots: HotspotDef[];
  tours: TourDef[];
  /** Present when the model can be walked through in first person (M5). */
  walkable?: WalkableDef;
};
