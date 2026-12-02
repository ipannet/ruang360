"use client";

import { useEffect, useRef, type ComponentRef } from "react";
import { useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { MathUtils, Vector3, type PerspectiveCamera } from "three";

type OrbitControlsImpl = ComponentRef<typeof OrbitControls>;
import type { PropertyModelSpec } from "../spec/types";
import { useViewer } from "../store/ViewerContext";

/** Orbit limits per mode. Interior views stay above the walls so rooms remain visible. */
export const LIMITS = {
  exterior: { minDistance: 6, maxDistance: 40, maxPolarAngle: Math.PI / 2 - 0.08 },
  interior: { minDistance: 3, maxDistance: 30, maxPolarAngle: 1.25 },
} as const;

const PAN_MARGIN = 2;

/**
 * Owns the camera: applies presets from the store, handles zoom requests,
 * and keeps panning near the house. Renders only on demand.
 */
export function CameraRig({ spec, keyTarget }: { spec: PropertyModelSpec; keyTarget: HTMLElement | null }) {
  const controls = useRef<OrbitControlsImpl>(null);
  // three.js objects are mutable by design; read them through get() inside effects.
  const get = useThree((s) => s.get);
  const cameraState = useViewer((s) => s.camera);
  const zoom = useViewer((s) => s.zoom);
  const mode = useViewer((s) => s.mode);
  const limits = LIMITS[mode];

  useEffect(() => {
    const preset = spec.cameraPresets.find((p) => p.id === cameraState.presetId);
    const c = controls.current;
    if (!preset || !c) return;
    const camera = get().camera as PerspectiveCamera;
    camera.position.set(...preset.position);
    if (preset.fov) camera.fov = preset.fov;
    camera.updateProjectionMatrix();
    c.target.set(...preset.target);
    c.update();
    get().invalidate();
  }, [get, cameraState.presetId, cameraState.nonce, spec]);

  useEffect(() => {
    const c = controls.current;
    if (!zoom || !c) return;
    const camera = get().camera;
    const offset = new Vector3().subVectors(camera.position, c.target);
    const length = MathUtils.clamp(offset.length() * zoom.factor, limits.minDistance, limits.maxDistance);
    camera.position.copy(c.target).add(offset.setLength(length));
    c.update();
    get().invalidate();
    // Only react to a new zoom request, not to mode changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom?.nonce]);

  const zoomBy = useViewer((s) => s.zoomBy);
  useEffect(() => {
    // Keyboard control on the focusable wrapper. Handled here rather than with
    // drei's `keyEvents`, whose listener is dropped when the controls reconnect.
    if (!keyTarget) return;
    const onKey = (e: KeyboardEvent) => {
      const c = controls.current;
      if (!c || e.altKey || e.ctrlKey || e.metaKey) return;
      const step = e.shiftKey ? 0.4 : 0.15;
      switch (e.key) {
        case "ArrowLeft":
          c.setAzimuthalAngle(c.getAzimuthalAngle() - step);
          break;
        case "ArrowRight":
          c.setAzimuthalAngle(c.getAzimuthalAngle() + step);
          break;
        case "ArrowUp":
          c.setPolarAngle(MathUtils.clamp(c.getPolarAngle() - step, 0.1, c.maxPolarAngle));
          break;
        case "ArrowDown":
          c.setPolarAngle(MathUtils.clamp(c.getPolarAngle() + step, 0.1, c.maxPolarAngle));
          break;
        case "+":
        case "=":
          zoomBy(0.8);
          break;
        case "-":
          zoomBy(1.25);
          break;
        default:
          return;
      }
      e.preventDefault();
      get().invalidate();
    };
    keyTarget.addEventListener("keydown", onKey);
    return () => keyTarget.removeEventListener("keydown", onKey);
  }, [keyTarget, get, zoomBy]);

  const { x, z, w, d } = spec.footprint;
  const top = Math.max(...spec.floors.map((f) => f.elevation + f.wallHeight));

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.15}
      screenSpacePanning
      minDistance={limits.minDistance}
      maxDistance={limits.maxDistance}
      maxPolarAngle={limits.maxPolarAngle}
      onChange={(e) => {
        // Keep the orbit centre near the house so it cannot be panned away and lost.
        const t = (e?.target as OrbitControlsImpl | undefined)?.target;
        if (!t) return;
        t.x = MathUtils.clamp(t.x, x - PAN_MARGIN, x + w + PAN_MARGIN);
        t.z = MathUtils.clamp(t.z, z - PAN_MARGIN, z + d + PAN_MARGIN);
        t.y = MathUtils.clamp(t.y, 0, top);
      }}
    />
  );
}
