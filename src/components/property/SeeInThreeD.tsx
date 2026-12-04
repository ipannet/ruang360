"use client";

import { requestRoom } from "@/viewer/events";

/**
 * Jumps to the 3D section and selects the room there. Without JavaScript it
 * still jumps to the 3D section, where the floor plan and room list are.
 */
export function SeeInThreeD({ roomId, label, roomName }: { roomId: string; label: string; roomName: string }) {
  return (
    <a
      href="#model"
      onClick={() => requestRoom(roomId)}
      aria-label={`${label}: ${roomName}`}
      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest underline decoration-brand decoration-2 underline-offset-4 hover:decoration-forest"
    >
      {label}
      <span aria-hidden="true">↗</span>
    </a>
  );
}
