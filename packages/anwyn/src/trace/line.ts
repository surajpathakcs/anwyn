// What the one line says: which step, and for how long. Pure.
import type { TraceStep } from "./types";

/** In place of a step's key: before the first step, and after the last. */
export const NONE = "none";
export const ALL = "all";
export const keyOf = (id: string): string => `step:${id}`;

const isOver = ({ state }: TraceStep): boolean => state === "done" || state === "failed";

/** What the line is about: whoever needs an answer, else the newest running step, else how it all ended. */
export function lineKey(steps: readonly TraceStep[], busy: boolean): string {
  if (steps.length === 0) return NONE;
  const asks = steps.find(({ state }) => state === "asking");
  if (asks) return keyOf(asks.id);
  const running = steps.filter(({ state }) => state === "running").at(-1);
  if (running) return keyOf(running.id);
  if (!busy && steps.every(isOver)) return ALL;
  // Between two steps the last one stays, rather than an ending that isn't one.
  return keyOf((steps.filter(isOver).at(-1) ?? steps[0]).id);
}

export const isGoing = (steps: readonly TraceStep[], busy: boolean): boolean => busy || !steps.every(isOver);

const stamp = (date: Date | undefined): number | null => {
  const at = date?.getTime() ?? NaN;
  return Number.isNaN(at) ? null : at;
};

/** How long one step took, or has taken by `now`. Null if that isn't known. */
export function stepTime(step: TraceStep, now: number | null): number | null {
  const from = stamp(step.from);
  const to = isOver(step) ? stamp(step.to) : step.state === "running" ? now : null;
  return from === null || to === null ? null : Math.max(0, to - from);
}

/** From the first beginning to the last end, or to `now` while it goes on. While it waits for the reader, null. */
export function wholeTime(steps: readonly TraceStep[], going: boolean, now: number | null): number | null {
  if (steps.some(({ state }) => state === "asking")) return null;
  const known = (list: (number | null)[]): number[] => list.filter((at) => at !== null);
  const starts = known(steps.map(({ from }) => stamp(from)));
  const ends = going ? known([now]) : known(steps.map(({ to }) => stamp(to)));
  if (starts.length === 0 || ends.length === 0) return null;
  return Math.max(0, Math.max(...ends) - Math.min(...starts));
}

/** "0.4 s", "12 s", "2 min 5 s", "1 h 4 min". */
export function sayTime(ms: number): string {
  if (ms < 950) return `${Math.max(0.1, Math.round(ms / 100) / 10)} s`;
  const seconds = Math.max(1, Math.floor(ms / 1000));
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  const [whole, rest, big, small] =
    minutes < 60 ? [minutes, seconds % 60, "min", "s"] : [Math.floor(minutes / 60), minutes % 60, "h", "min"];
  return rest === 0 ? `${whole} ${big}` : `${whole} ${big} ${rest} ${small}`;
}

export const saySteps = (count: number, failed: number): string =>
  `${count} ${count === 1 ? "step" : "steps"}${failed > 0 ? `, ${failed} failed` : ""}`;
