import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactElement } from "react";
import { asText } from "../internal/key";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useIsoLayoutEffect } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { byKey } from "./flight";
import { add, rangeOf, toggle } from "../internal/range";
import { Tile } from "./tile";
import { Tray } from "./tray";
import type { SelectionProps } from "./types";
import { useGaps } from "./use-gaps";

const NONE: readonly string[] = [];

/**
 * A grid of things to pick several of. Each one picked leaves a small copy that flies to a pile on a toolbar, with what
 * you can do to them.
 */
export function Selection<T>({
  items,
  keyOf: given,
  nameOf,
  label,
  actions,
  children,
  selected,
  defaultSelected = NONE,
  onSelectedChange,
  thumb,
  columns,
  countOf = (n) => `${n} selected`,
  clearLabel = "Clear selection",
  theme = "auto",
  className,
  style,
  onKeyDown,
  ...rest
}: SelectionProps<T>): ReactElement {
  const keyOf = asText(given);
  const countId = useDomId("anwyn-selection-count");
  const grid = useRef<HTMLDivElement>(null);
  const leaving = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  /** Where a shift-click measures from. */
  const anchor = useRef<string | null>(null);
  const [own, setOwn] = useState(defaultSelected);

  const byId = new Map(items.map((item) => [keyOf(item), item]));
  const keys = [...byId.keys()];
  const order = JSON.stringify((selected ?? own).filter((key) => byId.has(key)));
  const picked = useMemo(() => JSON.parse(order) as string[], [order]);
  // An item that was removed isn't picked any more, even if it comes back.
  if (selected === undefined && own.length !== picked.length) setOwn(picked);
  useGaps(grid, leaving, keys);

  const change = (next: string[]): void => {
    setOwn(next);
    onSelectedChange?.(next);
  };
  const pick = (key: string, range: boolean): void => {
    const from = anchor.current;
    anchor.current = key;
    change(range && from !== null ? add(picked, rangeOf(keys, from, key)) : toggle(picked, key));
  };
  const onKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key.toLowerCase() === "a" && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      if (picked.length < keys.length) change(add(picked, keys));
    } else if (event.key === "Escape" && picked.length) {
      event.preventDefault();
      change([]);
    }
  };

  // The toolbar goes down with the focus on it, so the focus returns to the tiles.
  const up = picked.length > 0;
  useIsoLayoutEffect(() => {
    if (up || !grid.current || !tray.current?.contains(document.activeElement)) return;
    const tile = byKey(grid.current).get(anchor.current ?? "") ?? grid.current;
    tile.querySelector("input")?.focus({ preventScroll: true });
  }, [up]);

  const thumbOf = (key: string) => {
    const item = byId.get(key);
    if (item === undefined) return null;
    return thumb ? thumb(item) : <span className="anwyn-selection-letter">{Array.from(nameOf(item))[0]}</span>;
  };
  const across = columns
    ? ({ "--anwyn-selection-columns": `repeat(${Math.max(1, Math.round(columns))}, minmax(0, 1fr))` } as CSSProperties)
    : undefined;

  return (
    <div
      {...rest}
      className={cx("anwyn-selection", className)}
      style={{ ...across, ...style }}
      data-anwyn-theme={theme}
      data-anwyn-picking={up ? "" : undefined}
      onKeyDown={onKey}
    >
      <div ref={grid} role="group" aria-label={label} className="anwyn-selection-grid">
        {Array.from(byId, ([key, item]) => (
          <Tile key={key} id={key} name={nameOf(item)} picked={picked.includes(key)} onPick={pick}>
            {children(item, picked.includes(key))}
          </Tile>
        ))}
      </div>
      {/* Copies of removed tiles on their way out. Always empty to React. */}
      <div ref={leaving} className="anwyn-selection-leaving" aria-hidden="true" inert />
      <span id={countId} style={srOnly} aria-live="polite">
        {countOf(picked.length)}
      </span>
      <Tray
        ref={tray}
        picked={picked}
        actions={actions}
        countOf={countOf}
        labelledBy={countId}
        clearLabel={clearLabel}
        onClear={() => change([])}
        thumbOf={thumbOf}
        grid={grid}
      />
    </div>
  );
}
