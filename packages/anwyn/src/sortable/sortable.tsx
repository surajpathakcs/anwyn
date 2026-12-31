import { useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { flushSync } from "react-dom";
import { asText } from "../internal/key";
import { cx } from "../internal/cx";
import { srOnly } from "../internal/sr-only";
import type { Drag } from "./drag";
import { fadeAway, rowsOf } from "./glide";
import { inserted, moved } from "./order";
import { Row } from "./row";
import type { SortableProps, SortableLabels } from "./types";
import { Undo } from "./undo";
import { useDrag } from "./use-drag";
import { useGlide } from "./use-glide";
import { useStage } from "./use-stage";
import { useUndo } from "./use-undo";

const WORDS: Required<SortableLabels> = {
  move: (name) => `Move ${name}`,
  remove: (name) => `Remove ${name}`,
  removed: (name) => `${name} removed`,
  undo: "Undo",
  lifted: (name, place, count) =>
    `${name} picked up, ${place} of ${count}. Up and down move it, space puts it down, escape puts it back.`,
  moved: (name, place, count) => `${name}, ${place} of ${count}.`,
  dropped: (name, place, count) => `${name} put down, ${place} of ${count}.`,
};

/**
 * A list to put in order by hand, by finger or by key. Rows step aside for the one you carry, glide whenever the order
 * changes, and can be removed with a moment to change your mind.
 */
export function Sortable<T>({
  items,
  onItemsChange,
  keyOf: given,
  nameOf,
  children,
  label,
  removable = false,
  empty,
  labels,
  theme = "auto",
  className,
  ...rest
}: SortableProps<T>): ReactElement {
  const say: Required<SortableLabels> = { ...WORDS, ...labels };
  const keyOf = asText(given);
  const list = useRef<HTMLUListElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [heard, setHeard] = useState("");
  /** The row picked up by key, and the order to go back to. */
  const [lifted, setLifted] = useState<{ key: string; before: readonly T[] } | null>(null);
  const undo = useUndo<T>();
  // If the app has put it back itself, there's nothing left to undo.
  const { removed } = undo;
  const missing = removed && !items.some((item) => keyOf(item) === keyOf(removed.item)) ? removed : null;
  const { measure, settle } = useGlide(list, JSON.stringify(items.map(keyOf)));

  useStage(stage, items.length);

  const change = (next: T[]): void => {
    measure();
    onItemsChange(next);
  };
  const grab = useDrag(list, (drag: Drag, keep) => {
    measure(); // while the row is still in hand, so it settles from there
    const { from, to } = drag.end();
    if (keep && from !== to) onItemsChange(moved(items, from, to));
    else settle();
  });

  const tell = (what: "lifted" | "moved" | "dropped", item: T, index: number): void =>
    setHeard(say[what](nameOf(item), index + 1, items.length));

  const onHandleKey = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const item = items[index];
    const isLifted = lifted?.key === keyOf(item);
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      setLifted(isLifted ? null : { key: keyOf(item), before: items });
      tell(isLifted ? "dropped" : "lifted", item, index);
      return;
    }
    if (!isLifted) return;
    if (event.key === "Escape") {
      event.preventDefault();
      change([...lifted.before]);
      setLifted(null);
      tell("dropped", item, lifted.before.indexOf(item));
      return;
    }
    const to = index + ({ ArrowUp: -1, ArrowDown: 1 }[event.key] ?? 0);
    if (to === index) return;
    event.preventDefault();
    if (to < 0 || to >= items.length) return;
    const handle = event.currentTarget;
    flushSync(() => change(moved(items, index, to)));
    handle.focus(); // moving it in the document can take the focus away
    handle.scrollIntoView({ block: "nearest" });
    tell("moved", item, to);
  };

  const remove = (index: number): void => {
    const el = list.current;
    if (!el) return;
    fadeAway(el, rowsOf(el)[index]);
    undo.keep({ item: items[index], at: index });
    const hadFocus = rowsOf(el)[index].contains(document.activeElement);
    flushSync(() => change(items.filter((_, i) => i !== index)));
    // Its button is gone: the one that took its place is where a keyboard carries on.
    const next = rowsOf(el).at(Math.min(index, items.length - 2));
    if (hadFocus) next?.querySelector<HTMLElement>(".anwyn-sortable-remove")?.focus({ preventScroll: true });
  };
  const restore = (): void => {
    if (missing) change(inserted(items, missing.at, missing.item));
    undo.forget();
  };

  return (
    <div {...rest} className={cx("anwyn-sortable", className)} data-anwyn-theme={theme}>
      <div ref={stage}>
        <ul role="list" ref={list} className="anwyn-sortable-list" aria-label={label}>
          {items.map((item, index) => (
            <Row
              key={keyOf(item)}
              id={keyOf(item)}
              moveLabel={say.move(nameOf(item))}
              removeLabel={say.remove(nameOf(item))}
              lifted={lifted?.key === keyOf(item)}
              onGrab={(event) => grab(event, index)}
              onHandleKey={(event) => onHandleKey(event, index)}
              onHandleBlur={() => setLifted(null)}
              onRemove={removable ? () => remove(index) : undefined}
            >
              {children(item)}
            </Row>
          ))}
        </ul>
        {items.length === 0 && empty !== undefined ? <div className="anwyn-sortable-empty">{empty}</div> : null}
      </div>
      {removable ? (
        <Undo
          message={missing ? say.removed(nameOf(missing.item)) : null}
          action={say.undo}
          onUndo={restore}
          onWait={undo.wait}
        />
      ) : null}
      <span role="status" style={srOnly}>
        {heard}
      </span>
    </div>
  );
}
