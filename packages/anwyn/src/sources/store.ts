// Which source has which number, and which one is pointed at. No React.
import { firstTimes, isSame } from "./numbers";

const NOBODY: readonly string[] = [];

export type Where = "list" | "text";

export interface Store {
  subscribe: (heard: () => void) => () => void;
  /** The ids in the order of the text, as it is in the page. */
  order: () => readonly string[];
  /** Notes an id while the text is drawn, so the first picture is right, also from the server. */
  meet: (id: string) => void;
  /** The order, and those met since in the order they were met. */
  soFar: () => readonly string[];
  /** A number has come into the page. Returns a way to take it out. */
  add: (el: HTMLElement, ids: readonly string[]) => () => void;
  /** Puts the numbers right now, if anything came or went. */
  settle: () => void;
  /** The ids pointed at in the list, or in the text. */
  lit: (where: Where) => readonly string[];
  light: (where: Where, ids: readonly string[]) => void;
  /** Only one panel is open: this closes the one before. Returns a way to say it has closed. */
  only: (close: () => void) => () => void;
}

export function createStore(): Store {
  const listeners = new Set<() => void>();
  const cites = new Map<HTMLElement, readonly string[]>();
  const met = new Set<string>();
  let order = NOBODY;
  const lit: Record<Where, readonly string[]> = { list: NOBODY, text: NOBODY };
  let waiting = false;
  let closeOpen: (() => void) | null = null;
  const tell = (): void => listeners.forEach((heard) => heard());

  const settle = (): void => {
    if (!waiting) return;
    waiting = false;
    const inText = [...cites].sort(([a], [b]) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    const next = firstTimes(inText.map(([, ids]) => ids));
    met.clear();
    if (isSame(next, order)) return;
    order = next;
    tell();
  };
  /** Once for all that change together, and still before they're painted. */
  const later = (): void => {
    if (waiting) return;
    waiting = true;
    queueMicrotask(settle);
  };

  return {
    subscribe(heard) {
      listeners.add(heard);
      return () => listeners.delete(heard);
    },
    order: () => order,
    meet: (id) => void met.add(id),
    soFar: () => firstTimes([order, [...met]]),
    add(el, ids) {
      cites.set(el, ids);
      later();
      return () => {
        cites.delete(el);
        later();
      };
    },
    settle,
    lit: (where) => lit[where],
    light(where, ids) {
      if (isSame(ids, lit[where])) return;
      lit[where] = ids;
      tell();
    },
    only(close) {
      if (closeOpen !== close) closeOpen?.();
      closeOpen = close;
      return () => {
        if (closeOpen === close) closeOpen = null;
      };
    },
  };
}
