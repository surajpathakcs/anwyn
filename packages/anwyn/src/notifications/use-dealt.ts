// What's been read or removed here, before the app has caught up: undo, and putting back what it refuses.
import { useEffect, useRef, useState } from "react";
import { useLatest } from "../internal/ref";
import { timeOf } from "./feed";
import type { Notice, NotificationsProps } from "./types";

/** How long there is to undo, in ms. */
export const UNDO = 5000;
/** How long after the app has finished a notice it kept comes back, in ms. */
const RETURN = 400;

/** An id and the time it had: the same one come again later is another matter. */
type Marks = ReadonlyMap<string, number>;

const attempt = (act: () => unknown): Promise<unknown> => new Promise((resolve) => resolve(act()));

export interface Pending {
  ids: readonly string[];
  stamps: Marks;
}

export function useDealt(
  items: readonly Notice[],
  { onRead, onRemove }: Pick<NotificationsProps, "onRead" | "onRemove">,
  failed: (what: "readFailed" | "removeFailed") => void,
) {
  const [read, setRead] = useState<Marks>(new Map());
  const [gone, setGone] = useState<Marks>(new Map());
  /** By the id of the row that offers the undo. */
  const [pending, setPending] = useState<ReadonlyMap<string, Pending>>(new Map());
  const latest = useLatest({ items, onRead, onRemove, failed, pending });
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const stampsOf = (ids: readonly string[]): Marks => {
    const wanted = new Set(ids);
    return new Map(
      latest.current.items.filter(({ id }) => wanted.has(id)).map(({ id, at }) => [id, timeOf(at)] as const),
    );
  };

  const isRead = (notice: Notice): boolean => notice.read === true || read.get(notice.id) === timeOf(notice.at);
  const isGone = (notice: Notice): boolean => gone.get(notice.id) === timeOf(notice.at);
  // Once the app says read itself, it's the app's to say otherwise.
  const taken = items.filter(({ id, read: told }) => told === true && read.has(id));
  if (taken.length > 0)
    setRead((marks) =>
      without(
        marks,
        taken.map(({ id }) => id),
      ),
    );
  // And one it has taken out may come back another day.
  if (gone.size > 0) {
    const there = new Set(items.map(({ id }) => id));
    const left = [...gone.keys()].filter((id) => !there.has(id));
    if (left.length > 0) setGone((marks) => without(marks, left));
  }

  // One that has come again while its undo was offered is news, and isn't to be removed.
  const again = [...pending].filter(([, { stamps }]) =>
    items.some(({ id, at }) => stamps.has(id) && stamps.get(id) !== timeOf(at)),
  );
  if (again.length > 0)
    setPending((all) =>
      without(
        all,
        again.map(([key]) => key),
      ),
    );

  const markRead = (ids: readonly string[]): void => {
    if (ids.length === 0) return;
    setRead((marks) => new Map([...marks, ...stampsOf(ids)]));
    const { onRead: tell } = latest.current;
    if (!tell) return;
    attempt(() => tell([...ids])).catch(() => {
      setRead((marks) => without(marks, ids));
      latest.current.failed("readFailed");
    });
  };

  const send = (ids: readonly string[]): void => {
    const { onRemove: tell } = latest.current;
    if (!tell) return;
    const back = (): void => setGone((marks) => without(marks, ids));
    attempt(() => tell([...ids])).then(
      // Kept by the app after all: it refused.
      () => void setTimeout(back, RETURN),
      () => {
        back();
        latest.current.failed("removeFailed");
      },
    );
  };
  const sendRef = useLatest(send);

  const drop = (key: string): Pending | undefined => {
    clearTimeout(timers.current.get(key));
    timers.current.delete(key);
    const one = latest.current.pending.get(key);
    setPending((all) => without(all, [key]));
    return one;
  };
  const commit = (key: string): void => {
    const one = drop(key);
    if (!one) return;
    setGone((marks) => new Map([...marks, ...one.stamps]));
    send(one.ids);
  };
  const commitRef = useLatest(commit);
  /** Starts the clock on an undo, or holds it while someone is on it. */
  const hold = (key: string, held: boolean): void => {
    clearTimeout(timers.current.get(key));
    if (!held)
      timers.current.set(
        key,
        setTimeout(() => commitRef.current(key), UNDO),
      );
  };
  const remove = (key: string, ids: readonly string[]): void => {
    setPending((all) => new Map(all).set(key, { ids, stamps: stampsOf(ids) }));
    hold(key, false);
  };
  const undo = (key: string): void => void drop(key);

  // Taken away before the time was up: it was still asked for.
  useEffect(() => {
    const clocks = timers.current;
    const asked = latest;
    const tell = sendRef;
    return () => {
      for (const [key, clock] of clocks) {
        clearTimeout(clock);
        const one = asked.current.pending.get(key);
        if (one) tell.current(one.ids);
      }
      clocks.clear();
    };
  }, [latest, sendRef]);

  return { isRead, isGone, pending, markRead, remove, undo, hold };
}

function without<T>(map: ReadonlyMap<string, T>, keys: readonly string[]): ReadonlyMap<string, T> {
  const next = new Map(map);
  for (const key of keys) next.delete(key);
  return next;
}
