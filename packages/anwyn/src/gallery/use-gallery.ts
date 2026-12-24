// The gallery's state: the chosen kind, the photo the keys are on, and keeping the wall laid out.
import { useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { near } from "./near";
import type { GalleryPhoto } from "./types";
import { createMemory, lay, type Plan } from "./wall";

interface Options extends Plan {
  photos: readonly GalleryPhoto[];
  tag: string | undefined;
  defaultTag: string;
  onTagChange: ((tag: string) => void) | undefined;
}

export interface Kind {
  tag: string;
  count: number;
}

export interface GalleryState {
  wall: RefObject<HTMLDivElement | null>;
  gauge: RefObject<HTMLDivElement | null>;
  kinds: Kind[];
  chosen: string;
  choose: (tag: string) => void;
  /** The photos of the chosen kind. */
  shown: GalleryPhoto[];
  /** Whether a kind has been changed, which is when the count is worth saying. */
  changed: boolean;
  /** The one photo Tab stops at. */
  stop: string | undefined;
  onFocus: (id: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

function count(photos: readonly GalleryPhoto[]): Kind[] {
  const found = new Map<string, number>();
  for (const photo of photos) for (const tag of new Set(photo.tags)) found.set(tag, (found.get(tag) ?? 0) + 1);
  return [...found].map(([tag, n]) => ({ tag, count: n }));
}

export function useGallery({ photos, tag, defaultTag, onTagChange, ...plan }: Options): GalleryState {
  const wall = useRef<HTMLDivElement>(null);
  const gauge = useRef<HTMLDivElement>(null);
  const memory = useRef(createMemory());
  const kinds = count(photos);

  const [own, setOwn] = useState(defaultTag);
  // A kind that has left the photos would leave an empty wall with no chip to show for it.
  const chosen = tag ?? (kinds.some((kind) => kind.tag === own) ? own : "");
  const shown = chosen ? photos.filter((photo) => photo.tags?.includes(chosen)) : [...photos];
  const [first] = useState(chosen);
  const [changed, setChanged] = useState(false);
  if (!changed && chosen !== first) setChanged(true);

  const [at, setAt] = useState<string>();
  const stop = (shown.find((photo) => photo.id === at) ?? shown.at(0))?.id;

  const latest = useLatest<Plan>(plan);
  const { layout, size, gap, below } = plan;
  const which = photos.map((p) => `${p.id} ${String(p.width / p.height)} ${String(shown.includes(p))}`).join();
  useIsoLayoutEffect(() => {
    if (wall.current && gauge.current) lay(wall.current, gauge.current.clientWidth, latest.current, memory.current);
  }, [which, layout, size, gap, below, latest]);

  useIsoLayoutEffect(() => {
    const el = gauge.current;
    if (!el) return;
    // The gauge never changes height, so laying out from here can't set the observer off again.
    const watch = new ResizeObserver(() => {
      if (wall.current && el.clientWidth !== memory.current.width)
        lay(wall.current, el.clientWidth, latest.current, memory.current);
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [latest]);

  const choose = (next: string): void => {
    if (next === chosen) return;
    setOwn(next);
    onTagChange?.(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const { key, currentTarget, target } = event;
    if (!/^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(key) || event.altKey || event.ctrlKey || event.metaKey) return;
    const buttons = [
      ...currentTarget.querySelectorAll<HTMLElement>(":scope > :not([data-anwyn-off]) > button.anwyn-gallery-frame"),
    ];
    const from = buttons.indexOf(target as HTMLElement);
    if (from < 0) return;
    event.preventDefault();
    const rtl = getComputedStyle(currentTarget).direction === "rtl";
    const to = near(memory.current.boxes, from, key, rtl);
    if (to !== null) buttons.at(to)?.focus();
  };

  return { wall, gauge, kinds, chosen, choose, shown, changed, stop, onFocus: setAt, onKeyDown };
}
