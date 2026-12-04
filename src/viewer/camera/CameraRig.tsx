"use client";

import { useEffect, useRef, type ComponentRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import type { PropertyModelSpec, Vec3, ViewerMode } from "../spec/types";
import { DOLLHOUSE_GAP } from "../spec/visibility";
import { useViewer } from "../store/ViewerContext";
import { lerp3, prefersReducedMotion, transitionProgress } from "./transition";

type OrbitControlsImpl = ComponentRef<typeof OrbitControls>;

/** Orbit limits per mode. Interior and dollhouse views stay above the walls so rooms remain visible. */
export const LIMITS: Record<ViewerMode, { minDistance: number; maxDistance: number; maxPolarAngle: number }> = {
  exterior: { minDistance: 6, maxDistance: 40, maxPolarAngle: Math.PI / 2 - 0.08 },
  interior: { minDistance: 3, maxDistance: 30, maxPolarAngle: 1.25 },
  dollhouse: { minDistance: 8, maxDistance: 45, maxPolarAngle: 1.2 },
};

const PAN_MARGIN = 2;

type Transition = { fromP: Vec3; toP: Vec3; fromT: Vec3; toT: Vec3; start: number };

/** Test and debugging hook on the canvas element: current camera and whether a move is running. */
export type CameraDebug = () => { position: Vec3; target: Vec3; presetPosition?: Vec3; presetTarget?: Vec3; moving: boolean };

/**
 * Owns the camera: moves smoothly between presets (instantly with reduced
 * motion), handles zoom and keyboard requests, and keeps panning near the
 * house. Any user input cancels a running move. Renders only on demand.
 */
export function CameraRig({ spec, keyTarget }: { spec: PropertyModelSpec; keyTarget: HTMLElement | null }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const transition = useRef<Transition | null>(null);
  // three.js objects are mutable by design; read them through get() inside effects and frames.
  const get = useThree((s) => s.get);
  const cameraState = useViewer((s) => s.camera);
  const zoom = useViewer((s) => s.zoom);
  const mode = useViewer((s) => s.mode);
  const zoomBy = useViewer((s) => s.zoomBy);
  const pauseTour = useViewer((s) => s.pauseTour);
  const openHotspot = useViewer((s) => s.openHotspot);
  const limits = LIMITS[mode];
  const preset = spec.cameraPresets.find((p) => p.id === cameraState.presetId);

  // Move to the requested preset.
  useEffect(() => {
    const c = controls.current;
    if (!preset || !c) return;
    const camera = get().camera as PerspectiveCamera;
    if (preset.fov && camera.fov !== preset.fov) {
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
    }
    if (prefersReducedMotion()) {
      transition.current = null;
      camera.position.set(...preset.position);
      c.target.set(...preset.target);
      c.update();
    } else {
      transition.current = {
        fromP: camera.position.toArray() as Vec3,
        toP: preset.position,
        fromT: c.target.toArray() as Vec3,
        toT: preset.target,
        start: performance.now(),
      };
    }
    get().invalidate();
    // Re-run for every new request (nonce), including the same preset twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraState.nonce, cameraState.presetId]);

  useFrame(() => {
    const t = transition.current;
    const c = controls.current;
    if (!t || !c) return;
    const { eased, done } = transitionProgress(t.start, performance.now());
    get().camera.position.set(...lerp3(t.fromP, t.toP, eased));
    c.target.set(...lerp3(t.fromT, t.toT, eased));
    c.update();
    if (done) transition.current = null;
    else get().invalidate();
  });

  // Pointer, wheel or touch input on the 3D area cancels a camera move and pauses a
  // playing tour. Listening on the wrapper also covers input that starts on a hotspot.
  useEffect(() => {
    if (!keyTarget) return;
    const onInput = (e: Event) => {
      // A click on a hotspot button is not camera input.
      if ((e.target as Element | null)?.closest?.("[data-hotspot]")) return;
      transition.current = null;
      pauseTour();
    };
    const events = ["pointerdown", "wheel"] as const;
    for (const type of events) keyTarget.addEventListener(type, onInput, { passive: true });
    return () => {
      for (const type of events) keyTarget.removeEventListener(type, onInput);
    };
  }, [keyTarget, pauseTour]);

  // Zoom requests from the toolbar or keyboard.
  useEffect(() => {
    const c = controls.current;
    if (!zoom || !c) return;
    transition.current = null;
    const camera = get().camera;
    const offset = new Vector3().subVectors(camera.position, c.target);
    const length = MathUtils.clamp(offset.length() * zoom.factor, limits.minDistance, limits.maxDistance);
    camera.position.copy(c.target).add(offset.setLength(length));
    c.update();
    get().invalidate();
    // Only react to a new zoom request, not to mode changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom?.nonce]);

  // Keyboard control on the focusable wrapper. Handled here rather than with
  // drei's `keyEvents`, whose listener is dropped when the controls reconnect.
  useEffect(() => {
    if (!keyTarget) return;
    const onKey = (e: KeyboardEvent) => {
      const c = controls.current;
      if (!c || e.altKey || e.ctrlKey || e.metaKey) return;
      // Keys typed into hotspot buttons or panels inside the viewer are theirs.
      if (e.target !== keyTarget && e.key !== "Escape") return;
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
        case "Escape":
          openHotspot(null);
          break;
        default:
          return;
      }
      transition.current = null;
      e.preventDefault();
      get().invalidate();
    };
    keyTarget.addEventListener("keydown", onKey);
    return () => keyTarget.removeEventListener("keydown", onKey);
  }, [keyTarget, get, zoomBy, openHotspot]);

  // Debug hook for automated tests (camera state is otherwise invisible to them).
  useEffect(() => {
    const canvas = get().gl.domElement as HTMLCanvasElement & { __camera?: CameraDebug };
    canvas.__camera = () => ({
      position: get().camera.position.toArray() as Vec3,
      target: (controls.current?.target.toArray() ?? [0, 0, 0]) as Vec3,
      presetPosition: preset?.position,
      presetTarget: preset?.target,
      moving: transition.current !== null,
    });
  }, [get, preset]);

  const { x, z, w, d } = spec.footprint;
  const levels = spec.floors.length;
  const minX = x - (mode === "dollhouse" ? (levels - 1) * (w + DOLLHOUSE_GAP) : 0);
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
        t.x = MathUtils.clamp(t.x, minX - PAN_MARGIN, x + w + PAN_MARGIN);
        t.z = MathUtils.clamp(t.z, z - PAN_MARGIN, z + d + PAN_MARGIN);
        t.y = MathUtils.clamp(t.y, 0, top);
      }}
    />
  );
}
