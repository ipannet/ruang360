"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";

/** Copies the current page address to the clipboard. */
export function ShareLink() {
  const t = useTranslations("property.share");
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 3000);
  }

  return (
    <div className="flex items-center gap-3">
      <Button variant="secondary" onClick={copy}>
        {t("button")}
      </Button>
      <span role="status" className="text-sm text-muted">
        {state === "copied" ? t("copied") : state === "failed" ? t("failed") : ""}
      </span>
    </div>
  );
}
