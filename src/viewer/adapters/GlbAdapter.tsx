"use client";

import { useEffect, useMemo } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { ModelAdapter, ModelAdapterProps } from "./types";
import { applyGlbState, indexGlb, isShown, passesClicks, roomOf } from "./glbScene";

/**
 * Loads a GLB that follows docs/ASSET_PIPELINE.md and maps its named nodes to
 * the spec, so the same toolbar, floor plan, hotspots and tours work on it.
 */
function GlbHouse({ spec, visibility, selectedRoomId, onSelectRoom, shadows }: ModelAdapterProps) {
  // Draco is off: the decoder would otherwise be fetched from a third-party CDN.
  const gltf = useGLTF(spec.modelUrl!, false);
  const invalidate = useThree((s) => s.invalidate);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf]);
  const index = useMemo(() => indexGlb(scene, spec, shadows), [scene, spec, shadows]);

  useEffect(() => {
    if (index.missing.length && process.env.NODE_ENV !== "production")
      console.warn(`[viewer] GLB ${spec.modelUrl} is missing nodes: ${index.missing.join(", ")}`);
  }, [index, spec.modelUrl]);

  useEffect(() => {
    applyGlbState(index, spec, visibility, selectedRoomId);
    invalidate();
  }, [index, spec, visibility, selectedRoomId, invalidate]);

  const { x, z, w, d } = spec.footprint;
  return (
    <primitive
      object={scene}
      // GLB origin is the footprint centre (ASSET_PIPELINE); the spec uses a corner origin.
      position={[x + w / 2, 0, z + d / 2]}
      onClick={
        onSelectRoom &&
        ((e: ThreeEvent<MouseEvent>) => {
          // Hidden floors are still hit by the raycaster, and furniture sits on room floors:
          // let those clicks pass to the next object.
          if (!isShown(e.object) || passesClicks(e.object)) return;
          e.stopPropagation();
          if (e.delta > 4) return;
          const id = roomOf(e.object);
          if (id) onSelectRoom(id);
        })
      }
    />
  );
}

export const GlbAdapter: ModelAdapter = { source: "glb", Component: GlbHouse };
