"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import { useTranslations } from "next-intl";
import type { RoomInfo } from "@/data/types";
import { GlbAdapter } from "./adapters/GlbAdapter";
import { ProceduralAdapter } from "./adapters/ProceduralAdapter";
import type { ModelAdapter } from "./adapters/types";
import { CameraRig } from "./camera/CameraRig";
import { TIER_SETTINGS, type QualityTier } from "./capabilities";
import { HotspotPanel } from "./controls/HotspotPanel";
import { DollhouseLabels, Hotspots } from "./controls/Hotspots";
import { TourCaption } from "./controls/TourControls";
import { SCENE_COLORS } from "./procedural/palette";
import type { PropertyModelSpec } from "./spec/types";
import { computeVisibility } from "./spec/visibility";
import { useViewer } from "./store/ViewerContext";

/** Adding a model source means adding an adapter here; the shell itself does not change. */
const ADAPTERS: ModelAdapter[] = [ProceduralAdapter, GlbAdapter];

export type ViewerProps = {
  spec: PropertyModelSpec;
  rooms: RoomInfo[];
  detectedTier: QualityTier;
  /** Called when the GPU context is lost; the loader then shows the fallback. */
  onFatal: () => void;
};

function Scene({ spec, adapter, shadows }: { spec: PropertyModelSpec; adapter: ModelAdapter; shadows: boolean }) {
  const mode = useViewer((s) => s.mode);
  const activeFloorId = useViewer((s) => s.activeFloorId);
  const roofVisible = useViewer((s) => s.roofVisible);
  const wallsCut = useViewer((s) => s.wallsCut);
  const selectedRoomId = useViewer((s) => s.selectedRoomId);
  const selectRoom = useViewer((s) => s.selectRoom);
  const visibility = useMemo(
    () => computeVisibility(spec, { mode, activeFloorId, roofVisible, wallsCut }),
    [spec, mode, activeFloorId, roofVisible, wallsCut],
  );
  const { x, z, w, d } = spec.footprint;
  const Model = adapter.Component;

  return (
    <>
      <color attach="background" args={[SCENE_COLORS.background]} />
      <hemisphereLight args={[SCENE_COLORS.background, SCENE_COLORS.ground, 1.4]} />
      <directionalLight
        position={[x + w + 8, 18, z - 8]}
        intensity={1.8}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x + w / 2, -0.15, z + d / 2]} receiveShadow={shadows}>
        <circleGeometry args={[Math.max(w, d) * 1.6, 48]} />
        <meshStandardMaterial color={SCENE_COLORS.ground} roughness={1} />
      </mesh>
      {/* A GLB suspends while it downloads; the DOM overlay shows progress meanwhile. */}
      <Suspense fallback={null}>
        <Model spec={spec} visibility={visibility} selectedRoomId={selectedRoomId} onSelectRoom={selectRoom} shadows={shadows} />
        <Hotspots spec={spec} visibility={visibility} />
        <DollhouseLabels spec={spec} visibility={visibility} />
      </Suspense>
    </>
  );
}

/** Download progress for model files (GLB); nothing shows for generated models. */
function ModelProgress() {
  const t = useTranslations("viewer");
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <p role="status" className="absolute inset-x-0 top-1/2 mx-auto w-fit -translate-y-1/2 rounded-control bg-paper px-3 py-2 text-sm font-semibold text-forest shadow-sm">
      {t("loadingModel", { percent: Math.round(progress) })}
    </p>
  );
}

/**
 * Reports a lost GPU context. The listener is removed on unmount, before R3F
 * deliberately releases the context, so a planned remount is not an error.
 */
function ContextLossWatcher({ onLost }: { onLost: () => void }) {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    const handle = (e: Event) => {
      e.preventDefault();
      onLost();
    };
    canvas.addEventListener("webglcontextlost", handle);
    return () => canvas.removeEventListener("webglcontextlost", handle);
  }, [canvas, onLost]);
  return null;
}

/**
 * The 3D part of the viewer shell (lazy-loaded). It knows nothing about a
 * particular house: the spec provides the data and the adapter draws it.
 * Rendering is on demand only. Toolbar, floor plan and room list live in
 * ViewerLoader so the page layout does not shift when this loads.
 */
export default function Viewer({ spec, rooms, detectedTier, onFatal }: ViewerProps) {
  const t = useTranslations("viewer");
  const [keyTarget, setKeyTarget] = useState<HTMLDivElement | null>(null);
  const quality = useViewer((s) => s.quality);
  const tier = quality === "auto" ? detectedTier : quality;
  const settings = TIER_SETTINGS[tier];
  const initial = spec.cameraPresets.find((p) => p.id === spec.defaultPresets.exterior)!;

  const adapter = ADAPTERS.find((a) => a.source === spec.source);
  if (!adapter) throw new Error(`No model adapter for source "${spec.source}"`);

  return (
    <>
      <div
        ref={setKeyTarget}
        tabIndex={0}
        role="application"
        aria-roledescription={t("roleDescription")}
        aria-label={t("canvasLabel")}
        aria-describedby="viewer-hint"
        data-quality={tier}
        className="h-full w-full"
      >
        <Canvas
          // Antialiasing is fixed when the GPU context is created, so a tier change recreates the canvas.
          key={tier}
          frameloop="demand"
          dpr={[1, settings.maxDpr]}
          shadows={settings.shadows ? "percentage" : false}
          gl={{ antialias: settings.antialias, powerPreference: "default" }}
          camera={{ fov: 45, near: 0.1, far: 200, position: initial.position }}
          onCreated={({ gl }) => {
            // Exposes the render count so tests can prove nothing renders while idle.
            (gl.domElement as HTMLCanvasElement & { __renderCount?: () => number }).__renderCount = () => gl.info.render.frame;
          }}
        >
          <ContextLossWatcher onLost={onFatal} />
          <Scene spec={spec} adapter={adapter} shadows={settings.shadows} />
          <CameraRig spec={spec} keyTarget={keyTarget} />
        </Canvas>
      </div>
      {spec.isIllustrative ? (
        <p className="pointer-events-none absolute left-3 top-3 rounded-control border border-charcoal bg-paper px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-charcoal">
          {t("illustrative")}
        </p>
      ) : null}
      <TourCaption spec={spec} />
      <HotspotPanel spec={spec} rooms={rooms} />
      <ModelProgress />
    </>
  );
}
