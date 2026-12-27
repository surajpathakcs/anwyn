import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { Key } from "../internal/key";

/** What it says, for translating. Each one you leave out keeps its default. */
export interface SortableLabels {
  /** The handle's name. Default "Move Skye". */
  move?: (name: string) => string;
  /** The remove button's name. Default "Remove Skye". */
  remove?: (name: string) => string;
  /** Shown once something is removed. Default "Skye removed". */
  removed?: (name: string) => string;
  /** The button that brings it back. Default "Undo". */
  undo?: string;
  /** Told to screen readers when an item is picked up by key. */
  lifted?: (name: string, place: number, count: number) => string;
  /** Told to screen readers as it moves. */
  moved?: (name: string, place: number, count: number) => string;
  /** Told to screen readers when it's put down. */
  dropped?: (name: string, place: number, count: number) => string;
}

export interface SortableProps<T> extends Omit<ComponentPropsWithRef<"div">, "children" | "onChange"> {
  /** The items, in order. Change the order yourself, to sort by name say, and they glide to their new places. */
  items: readonly T[];
  /** Called with the new list when something is moved, removed or brought back. */
  onItemsChange: (items: T[]) => void;
  /** A stable, unique key for an item. Text or a number; it comes back as text. */
  keyOf: (item: T) => Key;
  /** An item's name, for screen readers and for the undo message. */
  nameOf: (item: T) => string;
  /** Draws an item. */
  children: (item: T) => ReactNode;
  /** The list's name for screen readers, such as "Places to visit". */
  label: string;
  /** Let items be removed, with a moment to undo it. Default false. */
  removable?: boolean;
  /** Shown in the list's place when nothing is left in it. */
  empty?: ReactNode;
  labels?: SortableLabels;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
