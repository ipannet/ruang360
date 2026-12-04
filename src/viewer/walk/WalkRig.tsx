"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils } from "three";
import type { PropertyModelSpec } from "../spec/types";
import { LOOK_SENSITIVITY, MAX_PITCH, MOVE_KEYS, movementFor, type WalkInput } from "./input";
import { useWalk } from "./WalkContext";
import { locate, tryMove, type WalkPos } from "./world";

/** Test and debugging hook on the canvas element: where the walker is and where it looks. */
export type WalkDebug = () => WalkPos & { heading: number; pitch: number };

/**
 * First-person camera. Reads keys, pointer and joystick input every frame,
 * moves with collision from the spec, and renders only while there is input.
 */
export function WalkRig({
  spec,
  keyTarget,
  input,
  measureFps,
}: {
  spec: PropertyModelSpec;
  keyTarget: HTMLElement | null;
  input: RefObject<WalkInput>;
  measureFps: boolean;
}) {
  // three.js objects are mutable by design; read them through get() inside effects and frames.
  const get = useThree((s) => s.get);
  const world = useWalk((s) => s.world);
  const request = useWalk((s) => s.request);
  const setLocation = useWalk((s) => s.setLocation);
  const setFps = useWalk((s) => s.setFps);
  const pose = useRef({ pos: request.pos, heading: 0, pitch: 0 });
  const fps = useRef({ frames: 0, since: 0 });
  const wasActive = useRef(false);

  const applyCamera = () => {
    const { pos, heading, pitch } = pose.current;
    const camera = get().camera;
    camera.position.set(pos.x, pos.y + world.eyeHeight, pos.z);
    camera.rotation.order = "YXZ";
    // three.js cameras look along -z; heading 0 faces +z.
    camera.rotation.set(pitch, heading + Math.PI, 0);
  };

  // Place the walker at the start or at a chosen room.
  useEffect(() => {
    pose.current = {
      pos: request.pos,
      heading: request.heading ?? pose.current.heading,
      pitch: 0,
    };
    applyCamera();
    get().invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request.nonce]);

  useFrame((_, delta) => {
    const i = input.current;
    // Rendering is on demand, so the first frame after standing still carries the idle
    // time: use one ordinary frame instead. After that use the real frame time (capped),
    // so slow devices walk at the same speed; tryMove splits long moves for collision.
    const dt = wasActive.current ? Math.min(delta, 0.25) : Math.min(delta, 1 / 60);
    const p = pose.current;
    const look = i.takeLook();
    if (look.dx || look.dy) {
      p.heading -= look.dx * LOOK_SENSITIVITY;
      p.pitch = MathUtils.clamp(p.pitch - look.dy * LOOK_SENSITIVITY, -MAX_PITCH, MAX_PITCH);
    }
    const m = movementFor(i, p.heading, dt);
    p.heading += m.dHeading;
    if (m.dx || m.dz) {
      p.pos = tryMove(world, p.pos, m.dx, m.dz);
      setLocation(locate(spec, world, p.pos));
    }
    applyCamera();
    wasActive.current = i.active;
    if (i.active) get().invalidate();

    if (measureFps) {
      const now = performance.now();
      fps.current.frames++;
      if (now - fps.current.since >= 1000) {
        setFps(Math.round((fps.current.frames * 1000) / (now - fps.current.since)));
        fps.current = { frames: 0, since: now };
      }
    }
  });

  // Keyboard and pointer input on the focusable wrapper.
  useEffect(() => {
    if (!keyTarget) return;
    const i = input.current;
    i.setWake(() => get().invalidate());
    let drag: { id: number; x: number; y: number; moved: number; mouse: boolean } | null = null;
    const locked = () => document.pointerLockElement === keyTarget;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target !== keyTarget || e.altKey || e.ctrlKey || e.metaKey || !MOVE_KEYS.has(e.code)) return;
      e.preventDefault();
      i.keys.add(e.code);
      i.wake();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      i.keys.delete(e.code);
    };
    const onBlur = () => i.keys.clear();

    const onPointerDown = (e: PointerEvent) => {
      // The joystick and overlay buttons handle their own pointers.
      if ((e.target as Element | null)?.closest?.("[data-walk-ui]")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (locked() || drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, mouse: e.pointerType === "mouse" };
      keyTarget.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (locked()) {
        // Mouse look: the view turns the way the mouse moves.
        i.addLook(e.movementX, e.movementY);
        return;
      }
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag = { ...drag, x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
      // Dragging grabs the scene, so the view turns against the drag.
      i.addLook(-dx, -dy);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      // A mouse click without dragging locks the pointer for mouse look (Esc releases it).
      if (drag.mouse && drag.moved < 4 && keyTarget.requestPointerLock) {
        try {
          void Promise.resolve(keyTarget.requestPointerLock()).catch(() => {});
        } catch {
          // Pointer lock is not available (some browsers, iframes); dragging still works.
        }
      }
      drag = null;
    };
    const onPointerCancel = () => {
      drag = null;
    };

    keyTarget.addEventListener("keydown", onKeyDown);
    keyTarget.addEventListener("keyup", onKeyUp);
    keyTarget.addEventListener("blur", onBlur);
    keyTarget.addEventListener("pointerdown", onPointerDown);
    keyTarget.addEventListener("pointermove", onPointerMove);
    keyTarget.addEventListener("pointerup", onPointerUp);
    keyTarget.addEventListener("pointercancel", onPointerCancel);
    return () => {
      keyTarget.removeEventListener("keydown", onKeyDown);
      keyTarget.removeEventListener("keyup", onKeyUp);
      keyTarget.removeEventListener("blur", onBlur);
      keyTarget.removeEventListener("pointerdown", onPointerDown);
      keyTarget.removeEventListener("pointermove", onPointerMove);
      keyTarget.removeEventListener("pointerup", onPointerUp);
      keyTarget.removeEventListener("pointercancel", onPointerCancel);
      i.keys.clear();
      i.setWake(() => {});
    };
  }, [keyTarget, input, get]);

  // Debug hook for automated tests (camera state is otherwise invisible to them).
  useEffect(() => {
    const canvas = get().gl.domElement as HTMLCanvasElement & { __walk?: WalkDebug };
    canvas.__walk = () => ({ ...pose.current.pos, heading: pose.current.heading, pitch: pose.current.pitch });
  }, [get]);

  return null;
}
