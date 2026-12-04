"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useTranslations, useLocale } from "next-intl";
import type { LocaleCode, RoomInfo } from "@/data/types";
import { Button } from "@/components/ui/Button";
import { TIER_SETTINGS, type QualityTier } from "../capabilities";
import { ContextLossWatcher, HouseScene, IllustrativeLabel, ModelProgress, adapterFor } from "../HouseScene";
import type { PropertyModelSpec } from "../spec/types";
import { walkthroughVisibility } from "../spec/visibility";
import { createWalkInput } from "./input";
import { Joystick } from "./Joystick";
import { useWalk } from "./WalkContext";
import { WalkRig } from "./WalkRig";

export type WalkthroughProps = {
  spec: PropertyModelSpec;
  rooms: RoomInfo[];
  detectedTier: QualityTier;
  measureFps: boolean;
  onFatal: () => void;
};

/** Where the walker is: floor and room, or the stairs. Announced politely to screen readers. */
function LocationLabel({ spec, rooms }: { spec: PropertyModelSpec; rooms: RoomInfo[] }) {
  const t = useTranslations("walk");
  const locale = useLocale() as LocaleCode;
  const location = useWalk((s) => s.location);
  const floor = spec.floors.find((f) => f.id === location.floorId);
  const room = rooms.find((r) => r.id === location.roomId);
  const text = location.onStairs ? t("stairs") : [floor?.label[locale], room?.name[locale]].filter(Boolean).join(" · ");
  return (
    <p
      data-walk-location
      aria-live="polite"
      className="pointer-events-none absolute right-3 top-3 max-w-[60%] rounded-control bg-forest px-3 py-1.5 text-right text-sm font-semibold text-ivory"
    >
      {text}
    </p>
  );
}

function Help({ onStart }: { onStart: () => void }) {
  const t = useTranslations("walk");
  return (
    <div
      data-walk-ui
      role="dialog"
      aria-labelledby="walk-help-title"
      className="absolute inset-x-3 top-14 mx-auto max-w-md rounded-card border border-line bg-paper p-5 text-sm shadow-sm"
    >
      <h2 id="walk-help-title" className="text-lg font-bold text-forest">
        {t("helpTitle")}
      </h2>
      <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5">
        <li>{t("helpKeys")}</li>
        <li>{t("helpMouse")}</li>
        <li>{t("helpTouch")}</li>
        <li>{t("helpStairs")}</li>
      </ul>
      <Button className="mt-4" onClick={onStart}>
        {t("startWalking")}
      </Button>
    </div>
  );
}

/**
 * First-person walkthrough (lazy-loaded). The house is drawn by the same
 * adapters as the orbit viewer; collision comes from the spec.
 */
export default function Walkthrough({ spec, rooms, detectedTier, measureFps, onFatal }: WalkthroughProps) {
  const t = useTranslations("walk");
  const [keyTarget, setKeyTarget] = useState<HTMLDivElement | null>(null);
  const [locked, setLocked] = useState(false);
  const input = useRef(createWalkInput());
  const helpOpen = useWalk((s) => s.helpOpen);
  const setHelpOpen = useWalk((s) => s.setHelpOpen);
  const fps = useWalk((s) => s.fps);
  const start = useWalk((s) => s.request.pos);
  const settings = TIER_SETTINGS[detectedTier];
  const visibility = useMemo(() => walkthroughVisibility(spec), [spec]);
  // Fails early, inside the error boundary, for a spec no adapter can draw.
  adapterFor(spec);

  useEffect(() => {
    const onChange = () => setLocked(Boolean(keyTarget) && document.pointerLockElement === keyTarget);
    document.addEventListener("pointerlockchange", onChange);
    return () => document.removeEventListener("pointerlockchange", onChange);
  }, [keyTarget]);

  return (
    <>
      <div
        ref={setKeyTarget}
        tabIndex={0}
        role="application"
        aria-roledescription={t("roleDescription")}
        aria-label={t("canvasLabel")}
        aria-describedby="walk-hint"
        data-quality={detectedTier}
        // touch-none: finger drags look around instead of scrolling the page.
        className="h-full w-full touch-none select-none"
      >
        <Canvas
          frameloop={measureFps ? "always" : "demand"}
          dpr={[1, settings.maxDpr]}
          shadows={settings.shadows ? "percentage" : false}
          gl={{ antialias: settings.antialias, powerPreference: "default" }}
          camera={{ fov: 70, near: 0.05, far: 200, position: [start.x, start.y + (spec.walkable?.eyeHeight ?? 1.6), start.z] }}
          onCreated={({ gl }) => {
            (gl.domElement as HTMLCanvasElement & { __renderCount?: () => number }).__renderCount = () => gl.info.render.frame;
          }}
        >
          <ContextLossWatcher onLost={onFatal} />
          <HouseScene spec={spec} visibility={visibility} shadows={settings.shadows} selectedRoomId={null} />
          <WalkRig spec={spec} keyTarget={keyTarget} input={input} measureFps={measureFps} />
        </Canvas>
        <Joystick input={input} />
      </div>
      {spec.isIllustrative ? <IllustrativeLabel /> : null}
      <LocationLabel spec={spec} rooms={rooms} />
      {locked ? (
        <p className="pointer-events-none absolute inset-x-0 bottom-4 mx-auto w-fit rounded-control bg-paper px-3 py-1.5 text-sm font-semibold text-forest">
          {t("locked")}
        </p>
      ) : null}
      {measureFps && fps !== null ? (
        <p data-walk-fps className="pointer-events-none absolute bottom-4 right-3 rounded-control bg-paper px-2 py-1 text-xs font-semibold tabular-nums text-charcoal">
          {t("fps", { fps })}
        </p>
      ) : null}
      {helpOpen ? (
        <Help
          onStart={() => {
            setHelpOpen(false);
            keyTarget?.focus();
          }}
        />
      ) : null}
      <ModelProgress />
    </>
  );
}
