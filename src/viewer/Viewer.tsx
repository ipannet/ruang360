"use client";

import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useTranslations } from "next-intl";
import type { RoomInfo } from "@/data/types";
import { CameraRig } from "./camera/CameraRig";
import { TIER_SETTINGS, type QualityTier } from "./capabilities";
import { HotspotPanel } from "./controls/HotspotPanel";
import { DollhouseLabels, Hotspots } from "./controls/Hotspots";
import { TourCaption } from "./controls/TourControls";
import { ContextLossWatcher, HouseScene, IllustrativeLabel, ModelProgress, adapterFor } from "./HouseScene";
import type { PropertyModelSpec } from "./spec/types";
import { computeVisibility } from "./spec/visibility";
import { useViewer } from "./store/ViewerContext";

export type ViewerProps = {
  spec: PropertyModelSpec;
  rooms: RoomInfo[];
  detectedTier: QualityTier;
  /** Called when the GPU context is lost; the loader then shows the fallback. */
  onFatal: () => void;
};

function Scene({ spec, shadows }: { spec: PropertyModelSpec; shadows: boolean }) {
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
  return (
    <HouseScene spec={spec} visibility={visibility} shadows={shadows} selectedRoomId={selectedRoomId} onSelectRoom={selectRoom}>
      <Hotspots spec={spec} visibility={visibility} />
      <DollhouseLabels spec={spec} visibility={visibility} />
    </HouseScene>
  );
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
  // Fails early, inside the error boundary, for a spec no adapter can draw.
  adapterFor(spec);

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
          <Scene spec={spec} shadows={settings.shadows} />
          <CameraRig spec={spec} keyTarget={keyTarget} />
        </Canvas>
      </div>
      {spec.isIllustrative ? <IllustrativeLabel /> : null}
      <TourCaption spec={spec} />
      <HotspotPanel spec={spec} rooms={rooms} />
      <ModelProgress />
    </>
  );
}
