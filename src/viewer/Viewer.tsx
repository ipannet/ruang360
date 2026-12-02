"use client";

import { useEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { useTranslations } from "next-intl";
import { useStore } from "zustand";
import type { RoomInfo } from "@/data/types";
import { ProceduralAdapter } from "./adapters/ProceduralAdapter";
import type { ModelAdapter } from "./adapters/types";
import { CameraRig } from "./camera/CameraRig";
import { classifyTier, readDeviceInfo, TIER_SETTINGS } from "./capabilities";
import { RoomList } from "./controls/RoomList";
import { ViewerToolbar } from "./controls/ViewerToolbar";
import { SCENE_COLORS } from "./procedural/palette";
import type { PropertyModelSpec } from "./spec/types";
import { computeVisibility } from "./spec/visibility";
import { ViewerProvider, useViewer } from "./store/ViewerContext";
import { createViewerStore } from "./store/viewerStore";

const ADAPTERS: ModelAdapter[] = [ProceduralAdapter];

export type ViewerProps = {
  spec: PropertyModelSpec;
  rooms: RoomInfo[];
  /** Called when the GPU context is lost; the loader then shows the fallback. */
  onFatal: () => void;
};

function Scene({ spec, adapter, shadows }: { spec: PropertyModelSpec; adapter: ModelAdapter; shadows: boolean }) {
  const mode = useViewer((s) => s.mode);
  const activeFloorId = useViewer((s) => s.activeFloorId);
  const roofVisible = useViewer((s) => s.roofVisible);
  const selectedRoomId = useViewer((s) => s.selectedRoomId);
  const selectRoom = useViewer((s) => s.selectRoom);
  const visibility = useMemo(
    () => computeVisibility(spec, { mode, activeFloorId, roofVisible }),
    [spec, mode, activeFloorId, roofVisible],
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
      <Model spec={spec} visibility={visibility} selectedRoomId={selectedRoomId} onSelectRoom={selectRoom} shadows={shadows} />
    </>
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
 * The 3D viewer shell. It knows nothing about a particular house: the spec
 * provides the data and the adapter draws it. Rendering is on demand only.
 */
export default function Viewer({ spec, rooms, onFatal }: ViewerProps) {
  const t = useTranslations("viewer");
  const [store] = useState(() => createViewerStore(spec));
  const [keyTarget, setKeyTarget] = useState<HTMLDivElement | null>(null);
  const [detectedTier] = useState(() => classifyTier(readDeviceInfo()));
  const quality = useStore(store, (s) => s.quality);
  const tier = quality === "auto" ? detectedTier : quality;
  const settings = TIER_SETTINGS[tier];
  const initial = spec.cameraPresets.find((p) => p.id === spec.defaultPresets.exterior)!;

  const adapter = ADAPTERS.find((a) => a.source === spec.source);
  if (!adapter) throw new Error(`No model adapter for source "${spec.source}"`);

  return (
    <ViewerProvider store={store}>
      <div className="flex flex-col gap-5">
        <div className="relative h-[60vh] max-h-[36rem] min-h-[22rem] overflow-hidden rounded-card border border-line">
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
        </div>
        <p id="viewer-hint" className="text-sm text-muted">
          {t("hint")}
        </p>
        <ViewerToolbar spec={spec} detectedTier={detectedTier} />
        <RoomList spec={spec} rooms={rooms} />
      </div>
    </ViewerProvider>
  );
}
