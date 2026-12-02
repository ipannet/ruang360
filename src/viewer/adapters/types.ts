import type { ComponentType } from "react";
import type { PropertyModelSpec } from "../spec/types";
import type { Visibility } from "../spec/visibility";

export type ModelAdapterProps = {
  spec: PropertyModelSpec;
  visibility: Visibility;
  selectedRoomId: string | null;
  /** Absent when rooms are not selectable (walkthrough): room floors then ignore the pointer. */
  onSelectRoom?: (roomId: string) => void;
  shadows: boolean;
};

/**
 * The viewer shell renders a model only through this interface, so a
 * procedural house and an imported GLB (M4) are interchangeable.
 */
export type ModelAdapter = {
  source: PropertyModelSpec["source"];
  Component: ComponentType<ModelAdapterProps>;
};
