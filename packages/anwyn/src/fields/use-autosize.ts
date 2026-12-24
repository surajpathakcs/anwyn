import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { createAutosize, type Autosize } from "./autosize";

/** Resizes on typing, a new value, a new width and a form reset, and reports the text each time it changes. */
export function useAutosize(
  area: RefObject<HTMLTextAreaElement | null>,
  rows: string,
  onText: (text: string) => void,
): void {
  const engine = useRef<Autosize | null>(null);
  const seen = useRef("");
  const report = useLatest(onText);

  useIsoLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    const size = createAutosize(el);
    engine.current = size;
    let alive = true;
    let later: ReturnType<typeof setTimeout> | undefined;
    let width = 0;
    const sync = (): void => {
      seen.current = el.value;
      report.current(el.value);
      size.update();
    };
    const onReset = (event: Event): void => {
      // The values go back only after the event.
      if (event.target === el.form && !event.defaultPrevented) later = setTimeout(sync);
    };
    const watch = new ResizeObserver(() => {
      const next = el.parentElement?.clientWidth ?? 0;
      if (next !== width) size.update();
      width = next;
    });
    if (el.parentElement) watch.observe(el.parentElement);
    el.addEventListener("input", sync);
    document.addEventListener("reset", onReset);
    void document.fonts.ready.then(() => {
      if (alive) size.update();
    });
    sync();
    return () => {
      alive = false;
      clearTimeout(later);
      watch.disconnect();
      el.removeEventListener("input", sync);
      document.removeEventListener("reset", onReset);
      size.stop();
      engine.current = null;
    };
  }, [area, report]);

  const lines = useRef(rows);
  useIsoLayoutEffect(() => {
    const el = area.current;
    if (!el || (el.value === seen.current && rows === lines.current)) return;
    seen.current = el.value;
    lines.current = rows;
    report.current(el.value);
    engine.current?.update();
  });
}
