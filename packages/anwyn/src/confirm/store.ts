// The questions waiting to be asked, oldest first, and who is there to ask them. No React.
// One asked while another's yes is under way is that one's own, and goes on top of it.
import type { ConfirmOptions } from "./types";

export interface Request {
  id: number;
  options: ConfirmOptions;
  resolve: (yes: boolean) => void;
  /** Its yes is under way. */
  busy: boolean;
  /** The question it was asked from within. */
  over?: number;
}

export interface Store {
  ask: (options: ConfirmOptions) => Promise<boolean>;
  answer: (id: number, yes: boolean) => void;
  /** Says whether the yes of one is under way. */
  busy: (id: number, busy: boolean) => void;
  /** The questions `asker` should be showing, each on top of the one before. Only the first of them shows any. */
  shown: (asker: object) => readonly Request[];
  /** Says `asker` is there. Returns how it leaves. */
  hold: (asker: object) => () => void;
  subscribe: (heard: () => void) => () => void;
  /** Whether anyone is there to ask. */
  attended: () => boolean;
}

export function createStore(): Store {
  let waiting: readonly Request[] = [];
  let askers: readonly object[] = [];
  let count = 0;
  const hearers = new Set<() => void>();
  const none: readonly Request[] = [];
  // The same list until it changes, as React wants it.
  let stack = none;
  const tell = (): void => {
    const next: Request[] = [];
    for (let at = waiting.find((request) => !request.over); at;) {
      next.push(at);
      const under = at.id;
      at = waiting.find((request) => request.over === under);
    }
    if (next.length !== stack.length || next.some((request, i) => request !== stack[i])) stack = next;
    for (const heard of hearers) heard();
  };

  return {
    ask: (options) =>
      new Promise((resolve) => {
        const over = stack.findLast((request) => request.busy)?.id;
        waiting = [...waiting, { id: ++count, options, resolve, busy: false, over }];
        tell();
      }),
    answer(id, yes) {
      const found = waiting.find((request) => request.id === id);
      if (!found) return;
      waiting = waiting.filter((request) => request !== found);
      // What was asked from within it and isn't answered yet comes next.
      const left = waiting.filter((request) => request.over === id);
      for (const request of left) request.over = found.over;
      if (!found.over) waiting = [...left, ...waiting.filter((request) => !left.includes(request))];
      tell();
      found.resolve(yes);
    },
    busy(id, busy) {
      const found = waiting.find((request) => request.id === id);
      if (found) found.busy = busy;
    },
    shown: (asker) => (askers[0] === asker ? stack : none),
    hold(asker) {
      askers = [...askers, asker];
      tell();
      return () => {
        askers = askers.filter((other) => other !== asker);
        tell();
        // React in development leaves and comes straight back. Only if nobody has is it a no.
        queueMicrotask(() => {
          if (askers.length) return;
          const left = waiting;
          waiting = [];
          for (const request of left) request.resolve(false);
        });
      };
    },
    subscribe(heard) {
      hearers.add(heard);
      return () => hearers.delete(heard);
    },
    attended: () => askers.length > 0,
  };
}

export const store = createStore();
