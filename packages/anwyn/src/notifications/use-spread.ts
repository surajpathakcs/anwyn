// The earlier ones of a thread unfold from beneath the newest, and fold back under it.
import { useRef, useState, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

const OPENS = 360;
const CLOSES = 270;

const canMove = (rows: readonly HTMLElement[]): boolean =>
  rows.length > 0 && "getAnimations" in rows[0] && !prefersReducedMotion();

/** Takes the rows to their whole height or to none, from where they are. False: another took over. */
function glide(rows: readonly HTMLElement[], isOpening: boolean, isNew = false): Promise<boolean> {
  if (!canMove(rows)) return Promise.resolve(true);
  const moves = rows.map((row) => {
    const { height: now, opacity } = getComputedStyle(row);
    for (const move of row.getAnimations()) move.cancel();
    const { height, borderBottomWidth } = getComputedStyle(row);
    const whole = { height, borderBottomWidth, opacity: 1 };
    const none = { height: "0px", borderBottomWidth: "0px", opacity: 0 };
    const from = isNew ? none : { height: now, opacity };
    return row.animate([from, isOpening ? whole : none], {
      duration: isOpening ? OPENS : CLOSES,
      easing: "cubic-bezier(0.4, 0, 0.1, 1)",
      fill: isOpening ? "none" : "forwards", // it's gone from the page right after
    });
  });
  return Promise.all(moves.map((move) => move.finished)).then(
    () => true,
    () => false,
  );
}

export interface Spread {
  /** The threads whose earlier ones are drawn: also those still folding. */
  open: ReadonlySet<string>;
  /** The threads that are asked to be spread. One that folds is one again from the press. */
  spread: ReadonlySet<string>;
  /** Spreads a thread, or folds it. `head` is the id of its newest. */
  toggle: (group: string, head: string) => void;
}

const without = (all: ReadonlySet<string>, group: string): ReadonlySet<string> =>
  new Set([...all].filter((one) => one !== group));

export function useSpread(root: RefObject<HTMLElement | null>): Spread {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [spread, setSpread] = useState<ReadonlySet<string>>(new Set());
  /** The head of a thread that has just been spread. */
  const fresh = useRef<string | null>(null);

  const under = (head: string): HTMLElement[] => {
    const rows: HTMLElement[] = [];
    const first = [...(root.current?.querySelectorAll<HTMLElement>("[data-id]") ?? [])].find(
      (row) => row.dataset.id === head,
    );
    let next = first?.nextElementSibling;
    while (next instanceof HTMLElement && next.hasAttribute("data-under")) {
      rows.push(next);
      next = next.nextElementSibling;
    }
    return rows;
  };

  useIsoLayoutEffect(() => {
    if (fresh.current === null) return;
    void glide(under(fresh.current), true, true);
    fresh.current = null;
  });

  return {
    open,
    spread,
    toggle(group, head) {
      if (!spread.has(group)) {
        setSpread(new Set([...spread, group]));
        if (open.has(group)) void glide(under(head), true);
        else {
          fresh.current = head;
          setOpen(new Set([...open, group]));
        }
        return;
      }
      setSpread(without(spread, group));
      const rows = under(head);
      if (!canMove(rows)) setOpen(without(open, group));
      else void glide(rows, false).then((isDone) => isDone && setOpen((all) => without(all, group)));
    },
  };
}
