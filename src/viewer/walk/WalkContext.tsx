"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useStore } from "zustand";
import type { WalkActions, WalkState, WalkStore } from "./walkStore";

const Ctx = createContext<WalkStore | null>(null);

export function WalkProvider({ store, children }: { store: WalkStore; children: ReactNode }) {
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/** Reads from the nearest walkthrough store. Works inside and outside the Canvas. */
export function useWalk<T>(selector: (s: WalkState & WalkActions) => T): T {
  const store = useContext(Ctx);
  if (!store) throw new Error("useWalk must be used inside <WalkProvider>");
  return useStore(store, selector);
}
