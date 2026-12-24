// Whether the menu is folded, shared by the top button and the sidebar's own Ctrl with B.
import { useSyncExternalStore } from "react";

export const KEY = "ashgrove-menu";
const listeners = new Set<() => void>();
let held: boolean | undefined;

function read(): boolean {
  if (held === undefined) {
    try {
      held = localStorage.getItem(KEY) === "1";
    } catch {
      held = false;
    }
  }
  return held;
}

export function setFolded(folded: boolean): void {
  held = folded;
  try {
    localStorage.setItem(KEY, folded ? "1" : "0");
  } catch {
    // Storage is off: the choice lasts until the page is left.
  }
  listeners.forEach((tell) => tell());
}

function watch(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** Undefined on the server, so the sidebar folds itself from what it remembers before the first paint. */
export const useKeptFolded = (): boolean | undefined => useSyncExternalStore(watch, read, () => undefined);
