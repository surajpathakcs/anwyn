// Whether the column is folded: the prop or our own, what was remembered, and Ctrl or Cmd with B.
import { useEffect, useState } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { keep, recall } from "./remember";

interface Options {
  collapsed: boolean | undefined;
  defaultCollapsed: boolean;
  onCollapsedChange: ((collapsed: boolean) => void) | undefined;
  remember: string | undefined;
  /** False where there's no column to fold. */
  keys: boolean;
}

const typing = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  target.closest("input, textarea, select, [contenteditable]:not([contenteditable=false])") !== null;

export function useFolded({ collapsed, defaultCollapsed, onCollapsedChange, remember, keys }: Options): boolean {
  const [own, setOwn] = useState(defaultCollapsed);
  const now = collapsed ?? own;
  const latest = useLatest({ now, controlled: collapsed !== undefined, onCollapsedChange, remember });

  useIsoLayoutEffect(() => {
    if (remember === undefined) return;
    const kept = recall(remember);
    if (kept !== null) setOwn(kept);
  }, [remember]);

  useEffect(() => {
    if (!keys) return;
    const onKey = (event: KeyboardEvent): void => {
      const chord = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
      if (!chord || event.key.toLowerCase() !== "b" || event.defaultPrevented || typing(event.target)) return;
      event.preventDefault();
      const { now: was, controlled, onCollapsedChange: tell, remember: key } = latest.current;
      if (!controlled) {
        setOwn(!was);
        if (key !== undefined) keep(key, !was);
      }
      tell?.(!was);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keys, latest]);

  // A folding driven from outside is remembered too.
  useEffect(() => {
    if (collapsed !== undefined && remember !== undefined) keep(remember, collapsed);
  }, [collapsed, remember]);

  return now;
}
