// What both pickers do: open and close the calendar, and keep the message under the field.
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../internal/media";

/** How long a finished range is seen before the calendar goes, in milliseconds. */
const SEEN = 320;

export function usePopover() {
  const anchor = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  /** Whether the caret stays in the field while the calendar is open. */
  const [typing, setTyping] = useState(false);
  const [phase, setPhase] = useState<"closed" | "open" | "chosen" | "leaving">("closed");

  const close = (refocus: boolean): void => {
    if (refocus) opener.current?.focus({ preventScroll: true });
    setPhase((now) => (now === "closed" ? now : "leaving"));
  };
  useEffect(() => {
    if (phase !== "chosen") return;
    const timer = setTimeout(() => close(true), SEEN);
    return () => clearTimeout(timer);
  }, [phase]);

  return {
    anchor,
    opener,
    phase,
    isOpen: phase === "open" || phase === "chosen",
    typing,
    open: (stay = false): void => {
      setTyping(stay);
      setPhase("open");
    },
    close,
    /** Closes it if it's open, and says whether it was. */
    shut: (): boolean => {
      if (phase !== "open" && phase !== "chosen") return false;
      setPhase("leaving");
      return true;
    },
    /** Closes after a moment to look. */
    done: (): void => {
      if (prefersReducedMotion()) close(true);
      else setPhase("chosen");
    },
    gone: (): void => setPhase("closed"),
  };
}

/** Calls `reset` when the form around the field is reset. */
export function useReset(ref: { current: HTMLElement | null }, reset: () => void): void {
  const latest = useRef(reset);
  useEffect(() => {
    latest.current = reset;
  });
  useEffect(() => {
    const form = ref.current?.closest("form");
    const listener = (): void => latest.current();
    form?.addEventListener("reset", listener);
    return () => form?.removeEventListener("reset", listener);
  }, [ref]);
}
