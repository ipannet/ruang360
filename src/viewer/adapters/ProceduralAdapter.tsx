"use client";

import { useEffect, useMemo, useState } from "react";
import { BoxGeometry, BufferGeometry, DoubleSide, Float32BufferAttribute } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ThreeEvent } from "@react-three/fiber";
import { floorBoxes, roofShape, type Box, type MaterialKey } from "../procedural/layout";
import { ROOM_COLORS, SCENE_COLORS } from "../procedural/palette";
import type { PropertyModelSpec, RoomDef, Vec3 } from "../spec/types";
import { WALL_CUT_HEIGHT } from "../spec/visibility";
import type { ModelAdapter, ModelAdapterProps } from "./types";

/** Clicks on solid parts stop here, so rooms behind walls or under slabs are not selected. */
const block = (e: ThreeEvent<MouseEvent>) => e.stopPropagation();

function mergeBoxes(boxes: Box[]): BufferGeometry {
  const parts = boxes.map((b) => new BoxGeometry(...b.size).translate(...b.center));
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Disposes GPU buffers when the geometry is replaced or unmounted. */
function useDisposable<T extends { dispose: () => void }>(value: T): T {
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

function MaterialMesh({ boxes, material, shadows }: { boxes: Box[]; material: MaterialKey; shadows: boolean }) {
  const geometry = useDisposable(useMemo(() => mergeBoxes(boxes), [boxes]));
  const glass = material === "glass";
  return (
    <mesh
      geometry={geometry}
      castShadow={shadows && !glass}
      receiveShadow={shadows}
      // Furniture lets clicks through to the room floor underneath.
      onClick={["wall", "slab", "stair", "glass"].includes(material) ? block : undefined}
    >
      <meshStandardMaterial color={SCENE_COLORS[material]} roughness={glass ? 0.1 : 0.85} transparent={glass} opacity={glass ? 0.35 : 1} />
    </mesh>
  );
}

function RoomFloor({ room, elevation, selected, onSelect }: { room: RoomDef; elevation: number; selected: boolean; onSelect?: (id: string) => void }) {
  const [hovered, setHovered] = useState(false);
  // Reset the pointer cursor if the room disappears while hovered (e.g. floor change).
  useEffect(() => () => void (document.body.style.cursor = ""), []);
  const inset = 0.05;
  const { x, z, w, d } = room.bounds;
  return (
    <mesh
      name={`ROOM_${room.id}`}
      position={[x + w / 2, elevation + 0.004, z + d / 2]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
      onClick={
        onSelect &&
        ((e) => {
          e.stopPropagation();
          // Ignore the click that ends an orbit drag.
          if (e.delta > 4) return;
          onSelect(room.id);
        })
      }
      onPointerOver={
        onSelect &&
        ((e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        })
      }
      onPointerOut={
        onSelect &&
        (() => {
          setHovered(false);
          document.body.style.cursor = "";
        })
      }
    >
      <planeGeometry args={[w - inset * 2, d - inset * 2]} />
      <meshStandardMaterial color={selected ? ROOM_COLORS.selected : hovered ? ROOM_COLORS.hover : ROOM_COLORS.base} roughness={0.9} />
    </mesh>
  );
}

function Floor({
  spec,
  floorId,
  offset,
  wallsCut,
  selectedRoomId,
  onSelectRoom,
  shadows,
}: { floorId: string; offset: Vec3; wallsCut: boolean } & Omit<ModelAdapterProps, "visibility">) {
  const floor = spec.floors.find((f) => f.id === floorId)!;
  const groups = useMemo(
    () => Object.entries(floorBoxes(spec, floorId, wallsCut ? WALL_CUT_HEIGHT : undefined)) as [MaterialKey, Box[]][],
    [spec, floorId, wallsCut],
  );
  return (
    <group name={`FLOOR_${floor.level}`} position={offset}>
      {groups.map(([material, boxes]) => (
        <MaterialMesh key={material} material={material} boxes={boxes} shadows={shadows} />
      ))}
      {spec.rooms
        .filter((r) => r.floorId === floorId)
        .map((r) => (
          <RoomFloor key={r.id} room={r} elevation={floor.elevation} selected={r.id === selectedRoomId} onSelect={onSelectRoom} />
        ))}
    </group>
  );
}

/** Gable prism built by hand: two slopes, two gable ends and a soffit. */
function buildRoof(spec: PropertyModelSpec): BufferGeometry | null {
  const r = roofShape(spec);
  if (!r) return null;
  const A = [r.x0, r.base, r.z0], B = [r.x0, r.base, r.z1], C = [r.x0, r.ridge, r.zm];
  const A2 = [r.x1, r.base, r.z0], B2 = [r.x1, r.base, r.z1], C2 = [r.x1, r.ridge, r.zm];
  const tris = [A, C2, A2, A, C, C2, B, B2, C2, B, C2, C, A, B, C, A2, C2, B2, A, A2, B2, A, B2, B];
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  return g;
}

function Roof({ spec, shadows }: { spec: PropertyModelSpec; shadows: boolean }) {
  const geometry = useMemo(() => buildRoof(spec), [spec]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  if (!geometry) return null;
  return (
    <mesh name="ROOF" geometry={geometry} castShadow={shadows} receiveShadow={shadows} onClick={block}>
      <meshStandardMaterial color={SCENE_COLORS.roof} roughness={0.8} side={DoubleSide} />
    </mesh>
  );
}

function ProceduralHouse({ spec, visibility, ...rest }: ModelAdapterProps) {
  return (
    <group>
      {spec.floors
        .filter((f) => visibility.floors[f.id])
        .map((f) => (
          <Floor key={f.id} spec={spec} floorId={f.id} offset={visibility.offsets[f.id]} wallsCut={visibility.wallsCut} {...rest} />
        ))}
      {visibility.roof ? <Roof spec={spec} shadows={rest.shadows} /> : null}
    </group>
  );
}

export const ProceduralAdapter: ModelAdapter = { source: "procedural", Component: ProceduralHouse };
