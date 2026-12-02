"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button, buttonStyles } from "@/components/ui/Button";
import type { LocaleCode, RoomInfo } from "@/data/types";
import { classifyTier, detectWebGL, readDeviceInfo, type QualityTier } from "../capabilities";
import type { PropertyModelSpec } from "../spec/types";
import { ErrorBoundary, Fallback, Loading, type Status } from "../ViewerLoader";
import { WalkProvider, useWalk } from "./WalkContext";
import { createWalkStore } from "./walkStore";

/** Taller than the orbit viewer: in first person the view is the whole experience. */
const BOX = "relative h-[70svh] max-h-[48rem] min-h-[22rem] overflow-hidden rounded-card border border-line";

// three.js and the scene are only downloaded when this renders on the client.
const Walkthrough = dynamic(() => import("./Walkthrough"), { ssr: false, loading: Loading });

function WalkControls({ spec, rooms, exitHref, ready }: { spec: PropertyModelSpec; rooms: RoomInfo[]; exitHref: string; ready: boolean }) {
  const t = useTranslations("walk");
  const locale = useLocale() as LocaleCode;
  const roomId = useWalk((s) => s.location.roomId);
  const goToRoom = useWalk((s) => s.goToRoom);
  const goToStart = useWalk((s) => s.goToStart);
  const helpOpen = useWalk((s) => s.helpOpen);
  const setHelpOpen = useWalk((s) => s.setHelpOpen);
  const name = (id: string) => rooms.find((r) => r.id === id)?.name[locale] ?? id;
  const floors = [...spec.floors].sort((a, b) => a.level - b.level);

  return (
    <fieldset disabled={!ready} data-walk-controls className="contents">
      <p id="walk-hint" className="text-sm text-muted">
        {t("hint")}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t("goTo")}
          <select
            value={roomId ?? ""}
            onChange={(e) => e.target.value && goToRoom(e.target.value)}
            className="min-h-11 rounded-control border border-line bg-paper px-3 font-normal"
          >
            <option value="" disabled>
              {t("choose")}
            </option>
            {floors.map((f) => (
              <optgroup key={f.id} label={f.label[locale]}>
                {spec.rooms
                  .filter((r) => r.floorId === f.id)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {name(r.id)}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <Button variant="secondary" onClick={goToStart}>
          {t("start")}
        </Button>
        <Button variant="secondary" aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}>
          {helpOpen ? t("hideHelp") : t("help")}
        </Button>
        <Link href={exitHref} className={buttonStyles("primary", "ml-auto")}>
          {t("exit")}
        </Link>
      </div>
    </fieldset>
  );
}

/**
 * Client entry for the walkthrough page: checks WebGL, shows a fallback with
 * retry when 3D is not available, and owns the walkthrough store.
 */
export function WalkthroughLoader({
  spec,
  rooms,
  exitHref,
  photosHref,
}: {
  spec: PropertyModelSpec;
  rooms: RoomInfo[];
  /** The property page, without locale. */
  exitHref: string;
  /** The property photos, as a full localised URL. */
  photosHref: string;
}) {
  const t = useTranslations("walk");
  const [store] = useState(() => createWalkStore(spec));
  const [status, setStatus] = useState<Status>("checking");
  const [attempt, setAttempt] = useState(0);
  const [detectedTier, setDetectedTier] = useState<QualityTier>("mid");
  const [measureFps, setMeasureFps] = useState(false);

  useEffect(() => {
    // WebGL, the device and the address can only be read in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetectedTier(classifyTier(readDeviceInfo()));
    setMeasureFps(new URLSearchParams(window.location.search).has("fps"));
    setStatus(detectWebGL() ? "ready" : "no-webgl");
  }, [attempt]);

  const failed = status === "no-webgl" || status === "crashed";

  return (
    <WalkProvider store={store}>
      <div className="flex flex-col gap-4">
        <div className={BOX}>
          {status === "checking" ? <Loading /> : null}
          {failed ? (
            <Fallback
              status={status}
              photosHref={photosHref}
              onRetry={() => {
                setStatus("checking");
                setAttempt((a) => a + 1);
              }}
            />
          ) : null}
          {status === "ready" ? (
            <ErrorBoundary key={attempt} onError={() => setStatus("crashed")}>
              <Walkthrough
                spec={spec}
                rooms={rooms}
                detectedTier={detectedTier}
                measureFps={measureFps}
                onFatal={() => setStatus("crashed")}
              />
            </ErrorBoundary>
          ) : null}
        </div>
        {failed ? (
          <Link href={exitHref} className={buttonStyles("primary", "self-start")}>
            {t("exit")}
          </Link>
        ) : (
          <WalkControls spec={spec} rooms={rooms} exitHref={exitHref} ready={status === "ready"} />
        )}
      </div>
    </WalkProvider>
  );
}
