"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { LocaleCode } from "@/data/types";
import { cn } from "@/lib/cn";
import type { PropertyModelSpec } from "../spec/types";
import { ALL_FLOORS, computeVisibility } from "../spec/visibility";
import { useViewer } from "../store/ViewerContext";
import type { QualityTier } from "../capabilities";

/** Toggle-style button. Separate buttons with gaps wrap cleanly on narrow screens. */
const segment = (active: boolean) =>
  cn(
    "min-h-11 rounded-control border border-forest px-4 text-sm font-semibold transition-colors duration-200",
    active ? "bg-forest text-ivory" : "bg-transparent text-forest hover:bg-sand/40",
  );

const plain = "min-h-11 rounded-control border border-forest px-4 text-sm font-semibold text-forest transition-colors duration-200 hover:bg-sand/40 disabled:cursor-not-allowed disabled:opacity-50";

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1.5">
      <span aria-hidden="true" className="text-xs font-semibold uppercase tracking-wide text-muted">
        {label}
      </span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/** Every control here calls exactly one store action. */
export function ViewerToolbar({ spec, detectedTier }: { spec: PropertyModelSpec; detectedTier: QualityTier }) {
  const t = useTranslations("viewer");
  const locale = useLocale() as LocaleCode;
  const mode = useViewer((s) => s.mode);
  const activeFloorId = useViewer((s) => s.activeFloorId);
  const roofVisible = useViewer((s) => s.roofVisible);
  const wallsCut = useViewer((s) => s.wallsCut);
  const quality = useViewer((s) => s.quality);
  const { setMode, selectFloor, toggleRoof, toggleWalls, resetCamera, zoomBy, setQuality } = useViewer((s) => s);
  const { roofAvailable } = computeVisibility(spec, { mode, activeFloorId, roofVisible, wallsCut });
  const floors = [...spec.floors].sort((a, b) => a.level - b.level);

  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
      <Group label={t("mode.label")}>
        {(["exterior", "interior", "dollhouse"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={segment(mode === m)}>
            {t(`mode.${m}`)}
          </button>
        ))}
      </Group>

      <Group label={t("floors.label")}>
        <button type="button" aria-pressed={activeFloorId === ALL_FLOORS} onClick={() => selectFloor(ALL_FLOORS)} className={segment(activeFloorId === ALL_FLOORS)}>
          {t("floors.all")}
        </button>
        {floors.map((f) => (
          <button key={f.id} type="button" aria-pressed={activeFloorId === f.id} onClick={() => selectFloor(f.id)} className={segment(activeFloorId === f.id)}>
            {f.label[locale]}
          </button>
        ))}
      </Group>

      <Group label={t("roof.label")}>
        <button
          type="button"
          aria-pressed={roofAvailable && roofVisible}
          disabled={!roofAvailable}
          aria-describedby={roofAvailable ? undefined : "roof-unavailable"}
          onClick={toggleRoof}
          className={segment(roofAvailable && roofVisible)}
        >
          {roofVisible && roofAvailable ? t("roof.hide") : t("roof.show")}
        </button>
      </Group>

      <Group label={t("walls.label")}>
        <button type="button" aria-pressed={wallsCut} onClick={toggleWalls} className={segment(wallsCut)}>
          {t("walls.cut")}
        </button>
      </Group>

      <Group label={t("camera.label")}>
        <>
          <button type="button" onClick={resetCamera} className={plain}>
            {t("camera.reset")}
          </button>
          <button type="button" onClick={() => zoomBy(0.75)} className={plain} aria-label={t("camera.zoomIn")}>
            +
          </button>
          <button type="button" onClick={() => zoomBy(1 / 0.75)} className={plain} aria-label={t("camera.zoomOut")}>
            −
          </button>
        </>
      </Group>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">{t("quality.label")}</span>
        <select
          value={quality}
          onChange={(e) => setQuality(e.target.value as typeof quality)}
          className="min-h-11 rounded-control border border-forest bg-paper px-3 text-sm text-charcoal"
        >
          <option value="auto">{t("quality.auto", { tier: t(`quality.${detectedTier}`) })}</option>
          <option value="low">{t("quality.low")}</option>
          <option value="mid">{t("quality.mid")}</option>
          <option value="high">{t("quality.high")}</option>
        </select>
      </label>

      {roofAvailable ? null : (
        <p id="roof-unavailable" className="basis-full text-sm text-muted">
          {mode === "dollhouse" ? t("roof.unavailableDollhouse") : t("roof.unavailable")}
        </p>
      )}
    </div>
  );
}
