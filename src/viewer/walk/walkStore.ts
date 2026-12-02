import { createStore } from "zustand/vanilla";
import type { PropertyModelSpec, WalkableDef } from "../spec/types";
import { buildWalkWorld, freeSpotInRoom, locate, type WalkLocation, type WalkPos, type WalkWorld } from "./world";

/** A request to place the walker somewhere (start point or a room). Applied when `nonce` changes. */
export type WalkRequest = { pos: WalkPos; heading?: number; nonce: number };

export type WalkState = {
  world: WalkWorld;
  location: WalkLocation;
  request: WalkRequest;
  helpOpen: boolean;
  /** Frames per second while moving, measured only when the page is opened with ?fps. */
  fps: number | null;
};

export type WalkActions = {
  setLocation: (location: WalkLocation) => void;
  goToRoom: (roomId: string) => void;
  goToStart: () => void;
  setHelpOpen: (open: boolean) => void;
  setFps: (fps: number) => void;
};

export type WalkStore = ReturnType<typeof createWalkStore>;

export function startPosition(spec: PropertyModelSpec, walkable: WalkableDef): WalkPos {
  const floor = spec.floors.find((f) => f.id === walkable.start.floorId);
  return { x: walkable.start.position[0], y: floor?.elevation ?? 0, z: walkable.start.position[1] };
}

/** One store per walkthrough. Requires `spec.walkable`. */
export function createWalkStore(spec: PropertyModelSpec) {
  const walkable = spec.walkable;
  if (!walkable) throw new Error(`Model "${spec.id}" has no walkthrough settings`);
  const world = buildWalkWorld(spec, walkable);
  const start = startPosition(spec, walkable);

  return createStore<WalkState & WalkActions>()((set, get) => ({
    world,
    location: locate(spec, world, start),
    request: { pos: start, heading: walkable.start.heading, nonce: 0 },
    helpOpen: true,
    fps: null,

    setLocation: (location) => {
      const l = get().location;
      if (l.floorId === location.floorId && l.roomId === location.roomId && l.onStairs === location.onStairs) return;
      set({ location });
    },

    goToRoom: (roomId) => {
      const room = spec.rooms.find((r) => r.id === roomId);
      const pos = room && freeSpotInRoom(spec, world, room);
      if (!pos) return;
      set({ request: { pos, nonce: get().request.nonce + 1 }, location: locate(spec, world, pos) });
    },

    goToStart: () =>
      set({ request: { pos: start, heading: walkable.start.heading, nonce: get().request.nonce + 1 }, location: locate(spec, world, start) }),

    setHelpOpen: (helpOpen) => set({ helpOpen }),

    setFps: (fps) => set({ fps }),
  }));
}
