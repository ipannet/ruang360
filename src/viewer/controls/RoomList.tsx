"use client";

import { useLocale, useTranslations } from "next-intl";
import type { LocaleCode, RoomInfo } from "@/data/types";
import { cn } from "@/lib/cn";
import type { PropertyModelSpec } from "../spec/types";
import { useViewer } from "../store/ViewerContext";

/**
 * Room list linked to the 3D model. Selecting a room here or by clicking its
 * floor in 3D updates the same store state.
 */
export function RoomList({ spec, rooms }: { spec: PropertyModelSpec; rooms: RoomInfo[] }) {
  const t = useTranslations("viewer.rooms");
  const locale = useLocale() as LocaleCode;
  const selectedRoomId = useViewer((s) => s.selectedRoomId);
  const selectRoom = useViewer((s) => s.selectRoom);
  const info = new Map(rooms.map((r) => [r.id, r]));
  const floors = [...spec.floors].sort((a, b) => a.level - b.level);
  const selected = spec.rooms.find((r) => r.id === selectedRoomId);
  const selectedFloor = selected && spec.floors.find((f) => f.id === selected.floorId);

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_minmax(16rem,22rem)]">
      <div className="flex flex-col gap-4">
        {floors.map((f) => (
          <div key={f.id} role="group" aria-label={f.label[locale]}>
            <p aria-hidden="true" className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              {f.label[locale]}
            </p>
            <ul className="flex flex-wrap gap-2">
              {spec.rooms
                .filter((r) => r.floorId === f.id)
                .map((r) => {
                  const active = r.id === selectedRoomId;
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectRoom(active ? null : r.id)}
                        className={cn(
                          "min-h-11 rounded-control border px-3 text-sm font-medium transition-colors duration-200",
                          active ? "border-forest bg-forest text-ivory" : "border-line bg-paper text-charcoal hover:border-forest",
                        )}
                      >
                        {info.get(r.id)?.name[locale] ?? r.id}
                      </button>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </div>

      <div aria-live="polite" className="rounded-card border border-line bg-paper p-4">
        {selected ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("selected")}</p>
            <p className="mt-1 text-lg font-bold text-forest">{info.get(selected.id)?.name[locale] ?? selected.id}</p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">{t("floor")}</dt>
              <dd>{selectedFloor?.label[locale]}</dd>
              <dt className="text-muted">{t("size")}</dt>
              <dd>
                {t("sizeValue", { w: selected.bounds.w.toFixed(1), d: selected.bounds.d.toFixed(1) })}
              </dd>
            </dl>
            <p className="mt-3 text-xs text-muted">{t("sizeNote")}</p>
            <button type="button" onClick={() => selectRoom(null)} className="mt-3 min-h-11 text-sm font-semibold text-forest underline underline-offset-4">
              {t("clear")}
            </button>
          </>
        ) : (
          <p className="text-sm text-muted">{t("none")}</p>
        )}
      </div>
    </div>
  );
}
