"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useStore } from "zustand";
import type { ViewerActions, ViewerState, ViewerStore } from "./viewerStore";

const Ctx = createContext<ViewerStore | null>(null);

export function ViewerProvider({ store, children }: { store: ViewerStore; children: ReactNode }) {
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/** Reads from the nearest viewer store. Works inside and outside the Canvas. */
export function useViewer<T>(selector: (s: ViewerState & ViewerActions) => T): T {
  const store = useContext(Ctx);
  if (!store) throw new Error("useViewer must be used inside <ViewerProvider>");
  return useStore(store, selector);
}
