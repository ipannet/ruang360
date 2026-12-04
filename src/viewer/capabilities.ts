/**
 * Device checks for the 3D viewer: WebGL support and a rough quality tier.
 * The tier only lowers cost (pixel ratio, antialiasing, shadows); every
 * feature works on every tier.
 */

export type QualityTier = "low" | "mid" | "high";

export type DeviceInfo = {
  cores?: number;
  /** navigator.deviceMemory in GB (Chromium only). */
  memoryGb?: number;
  /** Coarse pointer (touch-first device). */
  touch: boolean;
};

export type TierSettings = { maxDpr: number; antialias: boolean; shadows: boolean };

export const TIER_SETTINGS: Record<QualityTier, TierSettings> = {
  low: { maxDpr: 1, antialias: false, shadows: false },
  mid: { maxDpr: 1.5, antialias: true, shadows: false },
  high: { maxDpr: 2, antialias: true, shadows: true },
};

export function classifyTier({ cores, memoryGb, touch }: DeviceInfo): QualityTier {
  if ((memoryGb !== undefined && memoryGb <= 2) || (cores !== undefined && cores <= 2)) return "low";
  if (touch || (memoryGb !== undefined && memoryGb <= 4) || (cores !== undefined && cores <= 4)) return "mid";
  return "high";
}

export function readDeviceInfo(): DeviceInfo {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    cores: nav.hardwareConcurrency || undefined,
    memoryGb: nav.deviceMemory,
    touch: window.matchMedia?.("(pointer: coarse)").matches ?? false,
  };
}

/** True when the browser can create a WebGL context. The test context is released straight away. */
export function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
