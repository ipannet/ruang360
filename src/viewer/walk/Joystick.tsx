"use client";

import { useRef, useState, type PointerEvent, type RefObject } from "react";
import { useTranslations } from "next-intl";
import type { WalkInput } from "./input";

const RADIUS = 48;

/**
 * On-screen joystick for touch screens: push the knob to walk (up is forwards).
 * Shown only on devices whose main pointer is coarse; keyboards use W A S D.
 */
export function Joystick({ input }: { input: RefObject<WalkInput> }) {
  const t = useTranslations("walk");
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef<{ id: number; cx: number; cy: number } | null>(null);

  const update = (clientX: number, clientY: number) => {
    const a = active.current;
    if (!a) return;
    let dx = clientX - a.cx;
    let dy = clientY - a.cy;
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    input.current.setJoystick(dx / RADIUS, -dy / RADIUS);
  };

  const end = (e: PointerEvent<HTMLDivElement>) => {
    if (active.current?.id !== e.pointerId) return;
    active.current = null;
    setKnob({ x: 0, y: 0 });
    input.current.setJoystick(0, 0);
  };

  return (
    <div
      data-walk-ui
      data-joystick
      role="img"
      aria-label={t("joystick")}
      className="absolute bottom-5 left-5 hidden h-28 w-28 touch-none select-none items-center justify-center rounded-full border-2 border-forest bg-paper pointer-coarse:flex"
      onPointerDown={(e) => {
        e.preventDefault();
        const box = e.currentTarget.getBoundingClientRect();
        active.current = { id: e.pointerId, cx: box.left + box.width / 2, cy: box.top + box.height / 2 };
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (active.current?.id === e.pointerId) update(e.clientX, e.clientY);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span
        aria-hidden="true"
        className="block h-12 w-12 rounded-full bg-forest"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}
