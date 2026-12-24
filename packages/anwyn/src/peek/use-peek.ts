// Which row is pointed at or focused, and what that does to the floating picture.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useInView } from "../internal/in-view";
import { prefersReducedMotion, useMediaQuery } from "../internal/media";
import { createFloat, type Anchor, type Float } from "./engine";
import { slidesOf, type Slide } from "./shape";
import type { PeekItem } from "./types";

/** Where nothing floats and each row has a thumb. The same query as in peek.css. */
export const COMPACT = "(hover: none), (max-width: 39.99em)";

interface Pointed {
  id: string;
  by: "pointer" | "focus";
}

const ROW = "[data-anwyn-peek-row]";

export function usePeek(items: readonly PeekItem[]) {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const float = useRef<Float | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const pressed = useRef(false);

  const compact = useMediaQuery(COMPACT);
  const near = useInView(root, { rootMargin: "400px", once: true });
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [pointed, setPointed] = useState<Pointed | null>(null);
  // The last picture shown stays in the frame while the frame leaves or folds.
  const [held, setHeld] = useState<string | null>(null);

  const slides = slidesOf(items, failed);
  const on = pointed && items.some((item) => item.id === pointed.id) ? pointed : null;
  const current: Slide | undefined = slides.find((slide) => slide.item.id === on?.id);
  const shown = current ?? slides.find((slide) => slide.item.id === held) ?? slides[0];
  if (current && held !== current.item.id) setHeld(current.item.id);

  const fail = useCallback((src: string) => {
    setFailed((old) => (old.has(src) ? old : new Set(old).add(src)));
  }, []);

  useEffect(() => {
    if (!frame.current || !card.current) return;
    const made = createFloat(frame.current, card.current, prefersReducedMotion);
    float.current = made;
    return () => {
      made.dispose();
      float.current = null;
    };
  }, []);

  const rowOf = (id: string): Element | undefined =>
    [...(root.current?.querySelectorAll(ROW) ?? [])][items.findIndex((item) => item.id === id)];

  const anchorFor = ({ id, by }: Pointed): Anchor | null => {
    if (by === "pointer" && !prefersReducedMotion()) return { pointer: pointer.current };
    const row = rowOf(id);
    return row ? { row } : null;
  };

  const id = on?.id;
  const by = on?.by;
  const shape = current?.shape;
  useEffect(() => {
    const anchor = id !== undefined && by && !compact && shape !== undefined ? anchorFor({ id, by }) : null;
    if (anchor && shape !== undefined) float.current?.show(anchor, shape);
    else float.current?.hide();
    // anchorFor reads only refs and the rows as they are now.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new function every render must not reopen it
  }, [id, by, shape, compact]);

  const point = (next: Pointed | null): void => {
    setPointed((old) => (old?.id === next?.id && old?.by === next?.by ? old : next));
  };

  /** The row an element is in, if it's one of ours. */
  const itemAt = (target: EventTarget | null): PeekItem | undefined => {
    const row = target instanceof Element ? target.closest(ROW) : null;
    if (!row) return undefined;
    return items[[...(root.current?.querySelectorAll(ROW) ?? [])].indexOf(row)];
  };

  // The page moves under a resting mouse, and under the focused row.
  useEffect(() => {
    if (id === undefined || !by || compact) return;
    const moved = (): void => {
      if (by === "focus") {
        const anchor = anchorFor({ id, by });
        if (anchor && shape !== undefined) float.current?.show(anchor, shape);
      } else if ("elementFromPoint" in document) {
        const item = itemAt(document.elementFromPoint(pointer.current.x, pointer.current.y));
        point(item ? { id: item.id, by } : null);
      }
    };
    window.addEventListener("scroll", moved, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", moved, { capture: true });
  });

  const onPointer = (event: PointerEvent): void => {
    if (event.pointerType === "touch" || compact) return;
    pointer.current = { x: event.clientX, y: event.clientY };
    const item = itemAt(event.target);
    if (!item) return;
    point({ id: item.id, by: "pointer" });
    if (!prefersReducedMotion()) float.current?.point(pointer.current);
  };

  return {
    refs: { root, frame, card },
    compact,
    near,
    failed,
    fail,
    slides,
    shown,
    on: compact ? null : on,
    folded: on !== null && !current,
    list: {
      onPointerOver: onPointer,
      onPointerMove: onPointer,
      onPointerLeave: () => {
        if (on?.by === "pointer") point(null);
      },
      onPointerDown: () => {
        pressed.current = true;
      },
      onKeyDown: (event: KeyboardEvent) => {
        pressed.current = false;
        if (event.key === "Escape") point(null);
      },
      onFocus: (event: FocusEvent) => {
        // A press focuses too, and the picture is already at the mouse.
        const item = itemAt(event.target);
        if (item && !pressed.current && !compact) point({ id: item.id, by: "focus" });
      },
      onBlur: (event: FocusEvent) => {
        pressed.current = false;
        if (on?.by === "focus" && !itemAt(event.relatedTarget)) point(null);
      },
    },
  };
}
