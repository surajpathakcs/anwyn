import { useEffect, useRef, useState } from "react";
import { sift } from "./accept";
import { nextUp } from "./queue";
import type { UploadItem, UploadProps, UploadRefusal } from "./types";

export type Entry = UploadItem | { id: string; file: File; status: "refused"; why: UploadRefusal };

const held = (entries: readonly Entry[]): UploadItem[] =>
  entries.filter((entry): entry is UploadItem => entry.status !== "refused");

export interface Added {
  taken: File[];
  refused: { file: File; why: UploadRefusal }[];
}

/** The files and their uploads. `say` is told what a screen reader should hear. */
export function useQueue(
  props: Pick<UploadProps, "onUpload" | "onItemsChange" | "accept" | "maxSize" | "maxFiles" | "multiple">,
  say: (entry: Entry) => void,
) {
  const [entries, setEntries] = useState<readonly Entry[]>([]);
  const now = useRef<readonly Entry[]>(entries);
  const runs = useRef(new Map<string, AbortController>());
  const count = useRef(0);
  // Uploads outlive renders, so they read the latest callbacks from here.
  const latest = useRef({ props, say });
  useEffect(() => {
    latest.current = { props, say };
  });

  const commit = (next: readonly Entry[]): void => {
    now.current = next;
    setEntries(next);
    latest.current.props.onItemsChange?.(held(next));
  };
  const patch = (id: string, change: Partial<Pick<UploadItem, "status" | "progress">>): void => {
    commit(
      now.current.map((entry) => (entry.id === id && entry.status !== "refused" ? { ...entry, ...change } : entry)),
    );
  };
  const stop = (id: string): void => {
    runs.current.get(id)?.abort();
    runs.current.delete(id);
  };

  const run = async (item: UploadItem): Promise<void> => {
    const controller = new AbortController();
    const mine = (): boolean => runs.current.get(item.id) === controller;
    runs.current.set(item.id, controller);
    patch(item.id, { status: "uploading", progress: 0 });
    let status: "done" | "failed" = "done";
    try {
      await latest.current.props.onUpload(item.file, {
        signal: controller.signal,
        progress: (fraction) => {
          if (mine()) patch(item.id, { progress: Math.min(1, Math.max(0, fraction)) });
        },
      });
    } catch {
      status = "failed";
    }
    if (!mine()) return;
    runs.current.delete(item.id);
    patch(item.id, status === "done" ? { status, progress: 1 } : { status });
    latest.current.say({ ...item, status });
    pump();
  };
  const pump = (): void => {
    for (const id of nextUp(now.current)) {
      const item = held(now.current).find((one) => one.id === id);
      // An upload that fails at once pumps again from inside this loop.
      if (item?.status === "waiting") void run(item);
    }
  };

  const add = (files: readonly File[]): Added => {
    const { accept, maxSize, maxFiles = Infinity, multiple = true } = latest.current.props;
    const room = multiple ? maxFiles - held(now.current).length : 1;
    const result = sift(files, { accept, maxSize, room });
    if (!multiple && result.taken.length) for (const entry of now.current) stop(entry.id);
    const id = (): string => `file-${(count.current += 1)}`;
    const fresh: Entry[] = [
      ...result.taken.map((file): Entry => ({ id: id(), file, status: "waiting", progress: 0 })),
      ...result.refused.map(({ file, why }): Entry => ({ id: id(), file, status: "refused", why })),
    ];
    // Old refusals have been read by now.
    const kept = !multiple && result.taken.length ? [] : now.current.filter((entry) => entry.status !== "refused");
    commit([...kept, ...fresh]);
    pump();
    return result;
  };
  const remove = (id: string): void => {
    stop(id);
    commit(now.current.filter((entry) => entry.id !== id));
    pump();
  };
  const retry = (id: string): void => {
    patch(id, { status: "waiting", progress: 0 });
    pump();
  };

  useEffect(() => {
    const running = runs.current;
    // Effects can be torn down and set up again (a hidden Activity): what was aborted then has failed.
    for (const entry of now.current) {
      if (entry.status === "uploading" && !running.has(entry.id)) patch(entry.id, { status: "failed" });
    }
    pump();
    return () => {
      for (const controller of running.values()) controller.abort();
      running.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once a mount: both only read refs
  }, []);

  return { entries, add, remove, retry };
}
