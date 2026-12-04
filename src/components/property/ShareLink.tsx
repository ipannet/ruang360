"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";

const noSubscribe = () => () => {};

/**
 * Shares the property's clean address. Where the browser has a share sheet
 * (Web Share API) there is a "Share" button; "Copy link" is always there, so a
 * cancelled or unavailable share sheet never leaves the person stuck.
 */
export function ShareLink({ url, title }: { url: string; title: string }) {
  const t = useTranslations("property.share");
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  // Known only in the browser; the static page renders the copy button alone.
  const canShare = useSyncExternalStore(noSubscribe, () => typeof navigator.share === "function", () => false);

  async function share() {
    try {
      await navigator.share({ title, url });
    } catch {
      // Closed by the person, or no share targets: "Copy link" is right next to it.
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 3000);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {canShare ? (
        <Button variant="secondary" onClick={share}>
          {t("button")}
        </Button>
      ) : null}
      <Button variant="secondary" onClick={copy}>
        {t("copy")}
      </Button>
      <span role="status" className="text-sm text-muted">
        {state === "copied" ? t("copied") : state === "failed" ? t("failed") : ""}
      </span>
    </div>
  );
}
