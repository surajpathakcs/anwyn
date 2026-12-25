// The questions waiting to be asked, oldest first, and who is there to ask them. No React.
import type { ConfirmOptions } from "./types";

export interface Request {
  id: number;
  options: ConfirmOptions;
  resolve: (yes: boolean) => void;
}

export interface Store {
  ask: (options: ConfirmOptions) => Promise<boolean>;
  answer: (id: number, yes: boolean) => void;
  /** The question `asker` should be showing. Only the first of them shows any. */
  current: (asker: object) => Request | undefined;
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
  const tell = (): void => {
    for (const heard of hearers) heard();
  };

  return {
    ask: (options) =>
      new Promise((resolve) => {
        waiting = [...waiting, { id: ++count, options, resolve }];
        tell();
      }),
    answer(id, yes) {
      const found = waiting.find((request) => request.id === id);
      if (!found) return;
      waiting = waiting.filter((request) => request !== found);
      tell();
      found.resolve(yes);
    },
    current: (asker) => (askers[0] === asker ? waiting[0] : undefined),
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
