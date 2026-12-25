// Whether the story is open. A step that asks opens it.
import { useRef, useState, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import type { TraceProps } from "./types";

type Options = Pick<TraceProps, "steps" | "open" | "defaultOpen" | "onOpenChange">;

export function useStory(
  { steps, open, defaultOpen = false, onOpenChange }: Options,
  story: RefObject<HTMLElement | null>,
  line: RefObject<HTMLElement | null>,
): { isOpen: boolean; change: (open: boolean) => void } {
  // Ids may hold anything, so they're kept apart by JSON.
  const asking = JSON.stringify(steps.filter(({ state }) => state === "asking").map(({ id }) => id));
  const [own, setOwn] = useState(defaultOpen || asking !== "[]");
  const isOpen = open ?? own;
  const known = useRef(asking);

  const change = (next: boolean): void => {
    if (next === isOpen) return;
    setOwn(next);
    onOpenChange?.(next);
  };
  const latest = useLatest(change);

  useIsoLayoutEffect(() => {
    const before = JSON.parse(known.current) as string[];
    known.current = asking;
    if ((JSON.parse(asking) as string[]).some((id) => !before.includes(id))) latest.current(true);
  }, [asking, latest]);

  // Closed around the focus: it goes to the line, not to the page.
  useIsoLayoutEffect(() => {
    if (!isOpen && story.current?.contains(document.activeElement)) line.current?.focus({ preventScroll: true });
  }, [isOpen, story, line]);

  return { isOpen, change };
}
