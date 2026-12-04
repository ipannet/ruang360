"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { LocaleCode } from "@/data/types";
import { cn } from "@/lib/cn";
import type { PropertyModelSpec } from "../spec/types";
import { useViewer } from "../store/ViewerContext";
import { TRANSITION_MS } from "../camera/transition";

const plain =
  "min-h-11 rounded-control border border-forest px-4 text-sm font-semibold text-forest transition-colors duration-200 hover:bg-sand/40 disabled:cursor-not-allowed disabled:opacity-50";

/** Moves a playing tour on after each step's dwell time. */
export function TourRunner({ spec }: { spec: PropertyModelSpec }) {
  const tour = useViewer((s) => s.tour);
  const advanceTour = useViewer((s) => s.advanceTour);
  const step = tour ? spec.tours.find((t) => t.id === tour.id)?.steps[tour.step] : undefined;

  useEffect(() => {
    if (!tour?.playing || !step) return;
    const timer = window.setTimeout(advanceTour, step.dwellMs + TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [tour?.playing, tour?.step, step, advanceTour]);
  return null;
}

/** Caption of the current tour step, shown over the top of the 3D view. */
export function TourCaption({ spec }: { spec: PropertyModelSpec }) {
  const t = useTranslations("viewer.tour");
  const locale = useLocale() as LocaleCode;
  const tour = useViewer((s) => s.tour);
  const def = tour ? spec.tours.find((d) => d.id === tour.id) : undefined;
  const step = tour && def ? def.steps[tour.step] : undefined;
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-3 top-12 flex justify-center">
      {tour && def && step ? (
        <p className="max-w-xl rounded-card bg-charcoal/90 px-4 py-2 text-center text-sm text-paper">
          <span className="font-semibold">{t("step", { n: tour.step + 1, total: def.steps.length })}</span> · {step.caption[locale]}
        </p>
      ) : null}
    </div>
  );
}

/** Start, play/pause, previous, next and stop. Each button calls one store action. */
export function TourControls({ spec }: { spec: PropertyModelSpec }) {
  const t = useTranslations("viewer.tour");
  const locale = useLocale() as LocaleCode;
  const tour = useViewer((s) => s.tour);
  const { startTour, playTour, pauseTour, nextStep, prevStep, stopTour } = useViewer((s) => s);
  if (spec.tours.length === 0) return null;
  const def = tour ? spec.tours.find((d) => d.id === tour.id) : undefined;

  return (
    <div role="group" aria-label={t("label")} className="flex flex-col gap-1.5">
      <span aria-hidden="true" className="text-xs font-semibold uppercase tracking-wide text-muted">
        {t("label")}
      </span>
      <div className="flex flex-wrap gap-2">
        {!tour || !def ? (
          spec.tours.map((d) => (
            <button key={d.id} type="button" onClick={() => startTour(d.id)} className={cn(plain, "bg-forest text-ivory hover:bg-forest-hover")}>
              {t("start", { title: d.title[locale] })}
            </button>
          ))
        ) : (
          <>
            <button type="button" onClick={prevStep} disabled={tour.step === 0} className={plain}>
              {t("previous")}
            </button>
            {tour.playing ? (
              <button type="button" onClick={pauseTour} className={plain}>
                {t("pause")}
              </button>
            ) : (
              <button type="button" onClick={playTour} disabled={tour.step === def.steps.length - 1} className={plain}>
                {t("play")}
              </button>
            )}
            <button type="button" onClick={nextStep} disabled={tour.step === def.steps.length - 1} className={plain}>
              {t("next")}
            </button>
            <button type="button" onClick={stopTour} className={plain}>
              {t("stop")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
