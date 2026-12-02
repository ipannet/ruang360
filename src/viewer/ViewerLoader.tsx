"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button, buttonStyles } from "@/components/ui/Button";
import type { RoomInfo } from "@/data/types";
import { detectWebGL } from "./capabilities";
import type { PropertyModelSpec } from "./spec/types";

const FRAME = "flex h-[60vh] max-h-[36rem] min-h-[22rem] flex-col items-center justify-center gap-3 rounded-card border border-line bg-sand/50 p-8 text-center";

function Loading() {
  const t = useTranslations("viewer");
  return (
    <div role="status" data-viewer-loading className={FRAME}>
      <span aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-2 border-forest border-t-transparent" />
      <p className="font-semibold text-forest">{t("loading")}</p>
    </div>
  );
}

// three.js and the viewer are only downloaded when this component renders on the client.
const Viewer = dynamic(() => import("./Viewer"), { ssr: false, loading: Loading });

class ErrorBoundary extends Component<{ onError: (error: unknown) => void; children: ReactNode }, { failed: boolean }> {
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

type Status = "checking" | "ready" | "no-webgl" | "crashed";

function Fallback({ status, onRetry }: { status: "no-webgl" | "crashed"; onRetry: () => void }) {
  const t = useTranslations("viewer");
  return (
    <div role="alert" className={FRAME}>
      <h3 className="text-xl font-bold text-forest">{t("errorTitle")}</h3>
      <p className="max-w-md text-muted">{status === "no-webgl" ? t("noWebgl") : t("crashed")}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Button onClick={onRetry}>{t("retry")}</Button>
        <a href="#photos" className={buttonStyles("secondary")}>
          {t("viewPhotos")}
        </a>
      </div>
    </div>
  );
}

/**
 * Client entry for the 3D viewer: checks WebGL, lazy-loads the viewer and
 * shows a fallback with a retry and a link to the photos when anything fails.
 */
export function ViewerLoader({ spec, rooms }: { spec: PropertyModelSpec; rooms: RoomInfo[] }) {
  const [status, setStatus] = useState<Status>("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // WebGL can only be checked in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus(detectWebGL() ? "ready" : "no-webgl");
  }, [attempt]);

  if (status === "checking") return <Loading />;
  if (status === "no-webgl" || status === "crashed")
    return (
      <Fallback
        status={status}
        onRetry={() => {
          setStatus("checking");
          setAttempt((a) => a + 1);
        }}
      />
    );
  return (
    <ErrorBoundary key={attempt} onError={() => setStatus("crashed")}>
      <Viewer spec={spec} rooms={rooms} onFatal={() => setStatus("crashed")} />
    </ErrorBoundary>
  );
}
