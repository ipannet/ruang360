import type { Vec3 } from "../spec/types";

/** Camera move duration between presets. Reduced motion makes moves instant. */
export const TRANSITION_MS = 900;

export const easeInOutCubic = (k: number): number => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/** Progress 0..1 of a transition that started at `start`, eased. */
export function transitionProgress(start: number, now: number, duration = TRANSITION_MS): { k: number; eased: number; done: boolean } {
  const k = duration <= 0 ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
  return { k, eased: easeInOutCubic(k), done: k >= 1 };
}

export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
}
