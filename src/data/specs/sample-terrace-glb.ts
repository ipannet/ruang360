import type { PropertyModelSpec } from "@/viewer/spec/types";
import { sampleTerraceSpec } from "./sample-terrace";

/**
 * TEST spec: the same illustrative sample house, loaded from a GLB file instead of
 * being generated in code. Proves the GLB adapter drives the same controls.
 * The file is built by `node scripts/build-test-glb.mjs`. Not a real property.
 */
export const sampleTerraceGlbSpec: PropertyModelSpec = {
  ...sampleTerraceSpec,
  id: "sample-terrace-glb-v1",
  source: "glb",
  modelUrl: "/models/sample-terrace.glb",
};
