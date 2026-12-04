"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import { useTranslations } from "next-intl";
import { GlbAdapter } from "./adapters/GlbAdapter";
import { ProceduralAdapter } from "./adapters/ProceduralAdapter";
import type { ModelAdapter } from "./adapters/types";
import { SCENE_COLORS } from "./procedural/palette";
import type { PropertyModelSpec } from "./spec/types";
import type { Visibility } from "./spec/visibility";

/** Adding a model source means adding an adapter here; the viewers themselves do not change. */
const ADAPTERS: ModelAdapter[] = [ProceduralAdapter, GlbAdapter];

export function adapterFor(spec: PropertyModelSpec): ModelAdapter {
  const adapter = ADAPTERS.find((a) => a.source === spec.source);
  if (!adapter) throw new Error(`No model adapter for source "${spec.source}"`);
  return adapter;
}

type HouseSceneProps = {
  spec: PropertyModelSpec;
  visibility: Visibility;
  shadows: boolean;
  selectedRoomId: string | null;
  onSelectRoom?: (roomId: string) => void;
  /** Extra scene content that depends on the model (hotspots, labels). */
  children?: ReactNode;
};

/** Lights, ground and the model, shared by the orbit viewer and the walkthrough. */
export function HouseScene({ spec, visibility, shadows, selectedRoomId, onSelectRoom, children }: HouseSceneProps) {
  const { x, z, w, d } = spec.footprint;
  const Model = adapterFor(spec).Component;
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
        <Model spec={spec} visibility={visibility} selectedRoomId={selectedRoomId} onSelectRoom={onSelectRoom} shadows={shadows} />
        {children}
      </Suspense>
    </>
  );
}

/** Download progress for model files (GLB); nothing shows for generated models. */
export function ModelProgress() {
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
export function ContextLossWatcher({ onLost }: { onLost: () => void }) {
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

/** The "Sample — illustrative model" label over a 3D view. */
export function IllustrativeLabel() {
  const t = useTranslations("viewer");
  return (
    <p className="pointer-events-none absolute left-3 top-3 rounded-control border border-charcoal bg-paper px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-charcoal">
      {t("illustrative")}
    </p>
  );
}
