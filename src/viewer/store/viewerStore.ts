import { createStore } from "zustand/vanilla";
import type { PropertyModelSpec } from "../spec/types";
import { ALL_FLOORS, type ViewerMode } from "../spec/visibility";
import type { QualityTier } from "../capabilities";

export type QualitySetting = "auto" | QualityTier;

export type ViewerState = {
  mode: ViewerMode;
  /** A floor id or "all". */
  activeFloorId: string;
  roofVisible: boolean;
  selectedRoomId: string | null;
  /** The camera moves whenever `nonce` changes, so the same preset can be re-applied. */
  camera: { presetId: string; nonce: number };
  /** One-shot zoom request; factor < 1 moves closer. */
  zoom: { factor: number; nonce: number } | null;
  quality: QualitySetting;
};

export type ViewerActions = {
  setMode: (mode: ViewerMode) => void;
  selectFloor: (floorId: string) => void;
  toggleRoof: () => void;
  selectRoom: (roomId: string | null) => void;
  resetCamera: () => void;
  zoomBy: (factor: number) => void;
  setQuality: (quality: QualitySetting) => void;
};

export type ViewerStore = ReturnType<typeof createViewerStore>;

/** One store per viewer instance, bound to the spec it shows. */
export function createViewerStore(spec: PropertyModelSpec) {
  const ground = [...spec.floors].sort((a, b) => a.level - b.level)[0];
  const floorPreset = (id: string) => spec.floors.find((f) => f.id === id)?.cameraPresetId;
  const room = (id: string) => spec.rooms.find((r) => r.id === id);

  return createStore<ViewerState & ViewerActions>()((set, get) => {
    const moveCamera = (presetId: string) => ({ camera: { presetId, nonce: get().camera.nonce + 1 } });

    /** Where "Reset camera" goes for the current state. */
    const homePreset = (s: ViewerState): string => {
      if (s.selectedRoomId) return room(s.selectedRoomId)?.cameraPresetId ?? spec.defaultPresets.interior;
      if (s.mode === "interior")
        return s.activeFloorId === ALL_FLOORS ? spec.defaultPresets.interior : (floorPreset(s.activeFloorId) ?? spec.defaultPresets.interior);
      return spec.defaultPresets.exterior;
    };

    return {
      mode: "exterior",
      activeFloorId: ALL_FLOORS,
      roofVisible: true,
      selectedRoomId: null,
      camera: { presetId: spec.defaultPresets.exterior, nonce: 0 },
      zoom: null,
      quality: "auto",

      setMode: (mode) => {
        if (mode === "exterior") {
          set({ mode, roofVisible: true, activeFloorId: ALL_FLOORS, selectedRoomId: null, ...moveCamera(spec.defaultPresets.exterior) });
          return;
        }
        const floorId = get().activeFloorId === ALL_FLOORS ? ground.id : get().activeFloorId;
        set({ mode, roofVisible: false, activeFloorId: floorId, ...moveCamera(floorPreset(floorId) ?? spec.defaultPresets.interior) });
      },

      selectFloor: (floorId) => {
        if (floorId !== ALL_FLOORS && !floorPreset(floorId)) return;
        const s = get();
        const selected = s.selectedRoomId ? room(s.selectedRoomId) : undefined;
        const keepRoom = selected && selected.floorId === floorId;
        const next = { ...s, activeFloorId: floorId, selectedRoomId: keepRoom ? s.selectedRoomId : null };
        set({
          activeFloorId: floorId,
          selectedRoomId: next.selectedRoomId,
          ...(s.mode === "interior" ? moveCamera(homePreset(next)) : {}),
        });
      },

      toggleRoof: () => set({ roofVisible: !get().roofVisible }),

      selectRoom: (roomId) => {
        if (roomId === null) {
          set({ selectedRoomId: null });
          return;
        }
        const r = room(roomId);
        if (!r) return;
        set({ mode: "interior", roofVisible: false, activeFloorId: r.floorId, selectedRoomId: r.id, ...moveCamera(r.cameraPresetId) });
      },

      resetCamera: () => set(moveCamera(homePreset(get()))),

      zoomBy: (factor) => set({ zoom: { factor, nonce: (get().zoom?.nonce ?? 0) + 1 } }),

      setQuality: (quality) => set({ quality }),
    };
  });
}
