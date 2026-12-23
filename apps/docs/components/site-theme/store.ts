import { useSyncExternalStore } from "react";
import { KEY } from "./script";

const DARK = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

const isDark = (): boolean => {
  const { theme } = document.documentElement.dataset;
  return theme ? theme === "dark" : window.matchMedia(DARK).matches;
};

function watch(onChange: () => void): () => void {
  const system = window.matchMedia(DARK);
  listeners.add(onChange);
  system.addEventListener("change", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    system.removeEventListener("change", onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function setDark(dark: boolean): void {
  const theme = dark ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Storage is off: the choice lasts until the page is left.
  }
  listeners.forEach((tell) => tell());
}

/** Whether the docs are dark now: as chosen, or else as the system is. */
export const useDark = (): boolean => useSyncExternalStore(watch, isDark, () => false);
