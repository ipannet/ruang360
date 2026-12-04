"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button, buttonStyles } from "@/components/ui/Button";
import type { RoomInfo } from "@/data/types";
import { classifyTier, detectWebGL, readDeviceInfo, type QualityTier } from "./capabilities";
import { FloorPlan } from "./controls/FloorPlan";
import { RoomList } from "./controls/RoomList";
import { TourControls, TourRunner } from "./controls/TourControls";
import { ViewerToolbar } from "./controls/ViewerToolbar";
import type { PropertyModelSpec } from "./spec/types";
import { SELECT_ROOM_EVENT } from "./events";
import { ViewerProvider } from "./store/ViewerContext";
import { createViewerStore } from "./store/viewerStore";

/** Fixed height for the 3D area in every state, so nothing below it moves while it loads. */
export const BOX = "relative h-[60vh] max-h-[36rem] min-h-[22rem] overflow-hidden rounded-card border border-line";
export const PANEL = "flex h-full flex-col items-center justify-center gap-3 bg-sand/50 p-8 text-center";

export function Loading() {
  const t = useTranslations("viewer");
  return (
    <div role="status" data-viewer-loading className={PANEL}>
      <span aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-2 border-forest border-t-transparent" />
      <p className="font-semibold text-forest">{t("loading")}</p>
    </div>
  );
}

// three.js and the 3D scene are only downloaded when this renders on the client.
const Viewer = dynamic(() => import("./Viewer"), { ssr: false, loading: Loading });

export class ErrorBoundary extends Component<{ onError: (error: unknown) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export type Status = "checking" | "ready" | "no-webgl" | "crashed";

export function Fallback({
  status,
  onRetry,
  photosHref = "#photos",
}: {
  status: "no-webgl" | "crashed";
  onRetry: () => void;
  /** Where the property photos are (this page by default). */
  photosHref?: string;
}) {
  const t = useTranslations("viewer");
  return (
    <div role="alert" className={PANEL}>
      <h3 className="text-xl font-bold text-forest">{t("errorTitle")}</h3>
      <p className="max-w-md text-muted">{status === "no-webgl" ? t("noWebgl") : t("crashed")}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Button onClick={onRetry}>{t("retry")}</Button>
        <a href={photosHref} className={buttonStyles("secondary")}>
          {t("viewPhotos")}
        </a>
      </div>
    </div>
  );
}

/**
 * Client entry for the viewer. Owns the viewer store and renders the parts that
 * work without 3D (floor plan, room list) straight away; only the 3D scene is
 * lazy-loaded. Checks WebGL and shows a fallback with retry when anything fails.
 */
export function ViewerLoader({ spec, rooms }: { spec: PropertyModelSpec; rooms: RoomInfo[] }) {
  const t = useTranslations("viewer");
  const [store] = useState(() => createViewerStore(spec));
  const [status, setStatus] = useState<Status>("checking");
  const [attempt, setAttempt] = useState(0);
  const [detectedTier, setDetectedTier] = useState<QualityTier>("mid");

  useEffect(() => {
    // WebGL and the device can only be checked in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetectedTier(classifyTier(readDeviceInfo()));
    setStatus(detectWebGL() ? "ready" : "no-webgl");
  }, [attempt]);

  useEffect(() => {
    // "See in 3D" on a room elsewhere on the page selects that room here (floor plan too, so it works without WebGL).
    const onSelect = (e: Event) => {
      const id = (e as CustomEvent<unknown>).detail;
      if (typeof id === "string") store.getState().selectRoom(id);
    };
    window.addEventListener(SELECT_ROOM_EVENT, onSelect);
    return () => window.removeEventListener(SELECT_ROOM_EVENT, onSelect);
  }, [store]);

  const failed = status === "no-webgl" || status === "crashed";

  return (
    <ViewerProvider store={store}>
      <div className="flex flex-col gap-5">
        <div className={BOX}>
          {status === "checking" ? <Loading /> : null}
          {failed ? (
            <Fallback
              status={status}
              onRetry={() => {
                setStatus("checking");
                setAttempt((a) => a + 1);
              }}
            />
          ) : null}
          {status === "ready" ? (
            <ErrorBoundary key={attempt} onError={() => setStatus("crashed")}>
              <Viewer spec={spec} rooms={rooms} detectedTier={detectedTier} onFatal={() => setStatus("crashed")} />
            </ErrorBoundary>
          ) : null}
        </div>

        {/* 3D controls: disabled until the scene is ready, removed if 3D is not available. */}
        {failed ? null : (
          <fieldset disabled={status !== "ready"} data-viewer-controls className="contents">
            <p id="viewer-hint" className="text-sm text-muted">
              {t("hint")}
            </p>
            <ViewerToolbar spec={spec} detectedTier={detectedTier} />
            <TourControls spec={spec} />
          </fieldset>
        )}
        {status === "ready" ? <TourRunner spec={spec} /> : null}

        <div className="mt-2 grid gap-8 xl:grid-cols-[auto_1fr]">
          <section aria-labelledby="plan-title">
            <h3 id="plan-title" className="mb-3 text-lg font-bold">
              {t("plan.title")}
            </h3>
            <FloorPlan spec={spec} rooms={rooms} />
          </section>
          <section aria-labelledby="viewer-rooms-title">
            <h3 id="viewer-rooms-title" className="mb-3 text-lg font-bold">
              {t("rooms.heading")}
            </h3>
            <RoomList spec={spec} rooms={rooms} />
          </section>
        </div>
      </div>
    </ViewerProvider>
  );
}
