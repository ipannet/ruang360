import { createStore } from "zustand/vanilla";
import type { PropertyModelSpec, TourStep, ViewerMode } from "../spec/types";
import { ALL_FLOORS } from "../spec/visibility";
import type { QualityTier } from "../capabilities";

export type QualitySetting = "auto" | QualityTier;

export type TourState = { id: string; step: number; playing: boolean };

export type ViewerState = {
  mode: ViewerMode;
  /** A floor id or "all". */
  activeFloorId: string;
  roofVisible: boolean;
  wallsCut: boolean;
  selectedRoomId: string | null;
  activeHotspotId: string | null;
  /** The camera moves whenever `nonce` changes, so the same preset can be re-applied. */
  camera: { presetId: string; nonce: number };
  /** One-shot zoom request; factor < 1 moves closer. */
  zoom: { factor: number; nonce: number } | null;
  quality: QualitySetting;
  tour: TourState | null;
};

export type ViewerActions = {
  setMode: (mode: ViewerMode) => void;
  selectFloor: (floorId: string) => void;
  toggleRoof: () => void;
  toggleWalls: () => void;
  selectRoom: (roomId: string | null) => void;
  openHotspot: (hotspotId: string | null) => void;
  resetCamera: () => void;
  zoomBy: (factor: number) => void;
  setQuality: (quality: QualitySetting) => void;
  startTour: (tourId: string) => void;
  playTour: () => void;
  pauseTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  /** Called by the tour timer: next step, or pause on the last one. */
  advanceTour: () => void;
  stopTour: () => void;
};

export type ViewerStore = ReturnType<typeof createViewerStore>;

/** One store per viewer instance, bound to the spec it shows. */
export function createViewerStore(spec: PropertyModelSpec) {
  const ground = [...spec.floors].sort((a, b) => a.level - b.level)[0];
  const floorPreset = (id: string) => spec.floors.find((f) => f.id === id)?.cameraPresetId;
  const room = (id: string) => spec.rooms.find((r) => r.id === id);
  const tourById = (id: string) => spec.tours.find((t) => t.id === id);

  return createStore<ViewerState & ViewerActions>()((set, get) => {
    const moveCamera = (presetId: string) => ({ camera: { presetId, nonce: get().camera.nonce + 1 } });
    /** Any direct user change pauses a running tour so it does not fight the user. */
    const pauseIfTouring = () => {
      const t = get().tour;
      return t && t.playing ? { tour: { ...t, playing: false } } : {};
    };

    /** Where "Reset camera" goes for the current state. */
    const homePreset = (s: Pick<ViewerState, "mode" | "activeFloorId" | "selectedRoomId">): string => {
      if (s.mode === "dollhouse") return spec.defaultPresets.dollhouse;
      if (s.selectedRoomId) return room(s.selectedRoomId)?.cameraPresetId ?? spec.defaultPresets.interior;
      if (s.mode === "interior")
        return s.activeFloorId === ALL_FLOORS ? spec.defaultPresets.interior : (floorPreset(s.activeFloorId) ?? spec.defaultPresets.interior);
      return spec.defaultPresets.exterior;
    };

    /** The full view state a mode change produces (shared by user actions and tour steps). */
    const modeState = (mode: ViewerMode, floorId?: string, roomId?: string | null) => {
      if (mode === "exterior")
        return { mode, roofVisible: true, activeFloorId: ALL_FLOORS, selectedRoomId: null, activeHotspotId: null };
      if (mode === "dollhouse") return { mode, activeFloorId: ALL_FLOORS, selectedRoomId: roomId ?? null, activeHotspotId: null };
      const current = get().activeFloorId;
      const fallback = current === ALL_FLOORS ? ground.id : current;
      const r = roomId ? room(roomId) : undefined;
      return { mode, roofVisible: false, activeFloorId: floorId ?? r?.floorId ?? fallback, selectedRoomId: r?.id ?? null, activeHotspotId: null };
    };

    const applyStep = (step: TourStep) => ({ ...modeState(step.mode, step.floorId, step.roomId ?? null), ...moveCamera(step.presetId) });

    return {
      mode: "exterior",
      activeFloorId: ALL_FLOORS,
      roofVisible: true,
      wallsCut: false,
      selectedRoomId: null,
      activeHotspotId: null,
      camera: { presetId: spec.defaultPresets.exterior, nonce: 0 },
      zoom: null,
      quality: "auto",
      tour: null,

      setMode: (mode) => {
        // The dollhouse keeps the highlighted room; other modes start without one.
        const next = modeState(mode, undefined, mode === "dollhouse" ? get().selectedRoomId : null);
        set({ ...next, ...moveCamera(homePreset(next)), ...pauseIfTouring() });
      },

      selectFloor: (floorId) => {
        if (floorId !== ALL_FLOORS && !floorPreset(floorId)) return;
        const s = get();
        // Choosing one floor in dollhouse view means looking inside that floor.
        const mode: ViewerMode = s.mode === "dollhouse" && floorId !== ALL_FLOORS ? "interior" : s.mode;
        const selected = s.selectedRoomId ? room(s.selectedRoomId) : undefined;
        const selectedRoomId = selected && selected.floorId === floorId ? s.selectedRoomId : null;
        const next = { mode, activeFloorId: floorId, selectedRoomId, ...(mode === "interior" ? { roofVisible: false } : {}) };
        set({
          ...next,
          activeHotspotId: null,
          ...(mode !== s.mode || mode === "interior" ? moveCamera(homePreset({ ...s, ...next })) : {}),
          ...pauseIfTouring(),
        });
      },

      toggleRoof: () => set({ roofVisible: !get().roofVisible, ...pauseIfTouring() }),

      toggleWalls: () => set({ wallsCut: !get().wallsCut, ...pauseIfTouring() }),

      selectRoom: (roomId) => {
        if (roomId === null) {
          set({ selectedRoomId: null, ...pauseIfTouring() });
          return;
        }
        const r = room(roomId);
        if (!r) return;
        // The dollhouse already frames every room, so it only highlights.
        if (get().mode === "dollhouse") {
          set({ selectedRoomId: r.id, ...pauseIfTouring() });
          return;
        }
        set({ ...modeState("interior", r.floorId, r.id), ...moveCamera(r.cameraPresetId), ...pauseIfTouring() });
      },

      openHotspot: (hotspotId) => {
        if (hotspotId !== null && !spec.hotspots.some((h) => h.id === hotspotId)) return;
        set({ activeHotspotId: hotspotId });
      },

      resetCamera: () => set({ ...moveCamera(homePreset(get())), ...pauseIfTouring() }),

      zoomBy: (factor) => set({ zoom: { factor, nonce: (get().zoom?.nonce ?? 0) + 1 }, ...pauseIfTouring() }),

      setQuality: (quality) => set({ quality }),

      startTour: (tourId) => {
        const tour = tourById(tourId);
        if (!tour || tour.steps.length === 0) return;
        set({ tour: { id: tour.id, step: 0, playing: true }, ...applyStep(tour.steps[0]) });
      },

      playTour: () => {
        const t = get().tour;
        if (t) set({ tour: { ...t, playing: true } });
      },

      pauseTour: () => {
        const t = get().tour;
        if (t) set({ tour: { ...t, playing: false } });
      },

      nextStep: () => {
        const t = get().tour;
        const tour = t && tourById(t.id);
        if (!t || !tour || t.step >= tour.steps.length - 1) return;
        set({ tour: { ...t, step: t.step + 1 }, ...applyStep(tour.steps[t.step + 1]) });
      },

      prevStep: () => {
        const t = get().tour;
        const tour = t && tourById(t.id);
        if (!t || !tour || t.step === 0) return;
        set({ tour: { ...t, step: t.step - 1 }, ...applyStep(tour.steps[t.step - 1]) });
      },

      advanceTour: () => {
        const t = get().tour;
        const tour = t && tourById(t.id);
        if (!t || !tour || !t.playing) return;
        if (t.step >= tour.steps.length - 1) set({ tour: { ...t, playing: false } });
        else set({ tour: { ...t, step: t.step + 1 }, ...applyStep(tour.steps[t.step + 1]) });
      },

      stopTour: () => set({ tour: null }),
    };
  });
}
