"use client";

import { useLocale, useTranslations } from "next-intl";
import type { LocaleCode, RoomInfo } from "@/data/types";
import type { PropertyModelSpec } from "../spec/types";
import { useViewer } from "../store/ViewerContext";

/** Info panel for the open hotspot, shown over the bottom of the 3D view. */
export function HotspotPanel({ spec, rooms }: { spec: PropertyModelSpec; rooms: RoomInfo[] }) {
  const t = useTranslations("viewer.hotspots");
  const locale = useLocale() as LocaleCode;
  const activeId = useViewer((s) => s.activeHotspotId);
  const openHotspot = useViewer((s) => s.openHotspot);
  const hotspot = spec.hotspots.find((h) => h.id === activeId);

  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-start">
      {hotspot ? (
        <section
          aria-labelledby="hotspot-title"
          onKeyDown={(e) => e.key === "Escape" && openHotspot(null)}
          className="pointer-events-auto w-full max-w-sm rounded-card border border-line bg-paper p-4 shadow-md"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {rooms.find((r) => r.id === hotspot.roomId)?.name[locale] ?? hotspot.roomId}
          </p>
          <h3 id="hotspot-title" className="mt-1 text-lg font-bold text-forest">
            {hotspot.title[locale]}
          </h3>
          <p className="mt-2 text-sm">{hotspot.body[locale]}</p>
          <button
            type="button"
            onClick={() => openHotspot(null)}
            className="mt-3 min-h-11 text-sm font-semibold text-forest underline underline-offset-4"
          >
            {t("close")}
          </button>
        </section>
      ) : null}
    </div>
  );
}
