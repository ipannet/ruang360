import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "neutral" | "available" | "muted" | "sample";

const tones: Record<Tone, string> = {
  neutral: "bg-sand/50 text-charcoal",
  available: "bg-forest text-ivory",
  muted: "bg-line text-charcoal",
  sample: "border border-charcoal bg-paper text-charcoal",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-control px-2.5 py-1 text-xs font-semibold uppercase tracking-wide", tones[tone])}>
      {children}
    </span>
  );
}
