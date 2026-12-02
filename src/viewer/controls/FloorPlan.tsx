"use client";

import { useLocale, useTranslations } from "next-intl";
import type { LocaleCode, RoomInfo } from "@/data/types";
import { wallPieces } from "../procedural/layout";
import { wallAxis, wallLength } from "../spec/validate";
import type { PropertyModelSpec } from "../spec/types";
import { useViewer } from "../store/ViewerContext";
import { ROOM_COLORS } from "../procedural/palette";

const MARGIN = 0.6;

/**
 * Plan of each floor drawn from the model spec. Rooms are buttons: selecting
 * one here selects it in 3D and the other way round (same store).
 * Front of the house is at the bottom.
 */
export function FloorPlan({ spec, rooms }: { spec: PropertyModelSpec; rooms: RoomInfo[] }) {
  const t = useTranslations("viewer.plan");
  const locale = useLocale() as LocaleCode;
  const selectedRoomId = useViewer((s) => s.selectedRoomId);
  const selectRoom = useViewer((s) => s.selectRoom);
  const names = new Map(rooms.map((r) => [r.id, r.name[locale]]));
  const { x, z, w, d } = spec.footprint;
  // SVG y grows downwards; flip z so the front (z = 0) is at the bottom.
  const py = (zz: number) => z + d - (zz - z);
  const floors = [...spec.floors].sort((a, b) => a.level - b.level);

  return (
    <div>
      <div className="flex flex-wrap gap-6">
        {floors.map((floor) => (
          <figure key={floor.id} className="flex flex-col items-center gap-2">
            <svg
              viewBox={`${x - MARGIN} ${z - MARGIN} ${w + MARGIN * 2} ${d + MARGIN * 2 + 0.8}`}
              className="h-auto w-40 sm:w-48"
              role="group"
              aria-label={t("floorLabel", { floor: floor.label[locale] })}
            >
              <rect x={x} y={z} width={w} height={d} fill="#fbfaf6" />
              {spec.stairs
                .filter((s) => s.fromFloorId === floor.id || s.toFloorId === floor.id)
                .map((s) => {
                  const steps = Array.from({ length: s.steps + 1 }, (_, i) => s.bounds.z + (s.bounds.d / s.steps) * i);
                  return (
                    <g key={s.id} aria-hidden="true" stroke="#4f625a" strokeWidth={0.03}>
                      <rect x={s.bounds.x} y={py(s.bounds.z + s.bounds.d)} width={s.bounds.w} height={s.bounds.d} fill="none" />
                      {steps.map((zz) => (
                        <line key={zz} x1={s.bounds.x} x2={s.bounds.x + s.bounds.w} y1={py(zz)} y2={py(zz)} />
                      ))}
                    </g>
                  );
                })}
              {spec.rooms
                .filter((r) => r.floorId === floor.id)
                .map((r) => {
                  const b = r.bounds;
                  const selected = r.id === selectedRoomId;
                  const name = names.get(r.id) ?? r.id;
                  return (
                    <g
                      key={r.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={selected}
                      aria-label={name}
                      data-room={r.id}
                      onClick={() => selectRoom(selected ? null : r.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          selectRoom(selected ? null : r.id);
                        }
                      }}
                      className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-forest [&:focus-visible>rect]:[stroke-width:0.12]"
                    >
                      <rect
                        x={b.x + 0.06}
                        y={py(b.z + b.d) + 0.06}
                        width={b.w - 0.12}
                        height={b.d - 0.12}
                        fill={selected ? ROOM_COLORS.selected : ROOM_COLORS.base}
                        fillOpacity={selected ? 1 : 0.55}
                        stroke="none"
                      />
                      <text
                        x={b.x + b.w / 2}
                        y={py(b.z + b.d / 2)}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={b.w < 2.5 ? 0.32 : 0.4}
                        fill={selected ? "#fbfaf6" : "#263d35"}
                        aria-hidden="true"
                        className="font-sans"
                      >
                        {name.length > 14 && b.w < 3.5 ? name.split(" ")[0] : name}
                      </text>
                    </g>
                  );
                })}
              {spec.walls
                .filter((wall) => wall.floorId === floor.id && wallAxis(wall))
                .flatMap((wall) => {
                  // Solid wall parts at floor level; door openings leave gaps, windows show as thin lines.
                  const len = wallLength(wall);
                  const axis = wallAxis(wall);
                  const at = (a: number) =>
                    axis === "x"
                      ? [wall.from[0] + Math.sign(wall.to[0] - wall.from[0]) * a, py(wall.from[1])]
                      : [wall.from[0], py(wall.from[1] + Math.sign(wall.to[1] - wall.from[1]) * a)];
                  const pieces = wallPieces(len, 1, wall.openings).filter((p) => p.y0 === 0);
                  return [
                    ...pieces.map((p, i) => {
                      const [x1, y1] = at(p.a0);
                      const [x2, y2] = at(p.a1);
                      const isWindow = wall.openings.some((o) => o.kind === "window" && Math.abs(o.at - (p.a0 + p.a1) / 2) < 1e-6);
                      return (
                        <line
                          key={`${wall.id}-${i}`}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke="#263d35"
                          strokeWidth={isWindow ? 0.06 : wall.thickness}
                          strokeLinecap="square"
                          aria-hidden="true"
                        />
                      );
                    }),
                  ];
                })}
              <text x={x + w / 2} y={z + d + MARGIN + 0.5} textAnchor="middle" fontSize={0.38} fill="#4f625a" aria-hidden="true">
                {t("front")}
              </text>
            </svg>
            <figcaption className="text-sm font-semibold text-charcoal">{floor.label[locale]}</figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">{t("note")}</p>
    </div>
  );
}
