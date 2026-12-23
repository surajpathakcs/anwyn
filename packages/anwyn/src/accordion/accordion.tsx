import { useState, type KeyboardEvent, type ReactElement } from "react";
import { flushSync } from "react-dom";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { Row } from "./row";
import { moveTo, toggle } from "./rows";
import type { AccordionProps } from "./types";
import { useKeepPlace } from "./use-keep-place";

const TITLE = ".anwyn-accordion-title";

/** Titles that open to what's under them, which the browser's find on page can reach too. */
export function Accordion({
  items,
  multiple = false,
  value,
  defaultValue = [],
  onValueChange,
  headingLevel = 3,
  theme = "auto",
  className,
  onKeyDown,
  ...rest
}: AccordionProps): ReactElement {
  const id = useDomId("anwyn-accordion");
  const [own, setOwn] = useState(() => (multiple ? defaultValue : defaultValue.slice(0, 1)));
  const open = value ?? own;
  // Found by the browser: it's about to scroll there, so everything must be in place at once.
  const [instant, setInstant] = useState(false);
  const keepPlace = useKeepPlace();

  const change = (next: string[]): void => {
    setOwn(next);
    onValueChange?.(next);
  };
  const press = (title: HTMLElement, rowId: string): void => {
    keepPlace(title);
    setInstant(false);
    change(toggle(open, rowId, multiple));
  };
  const find = (rowId: string): void => {
    if (open.includes(rowId)) return;
    flushSync(() => {
      setInstant(true);
      change(toggle(open, rowId, multiple, true));
    });
  };
  const move = (event: KeyboardEvent<HTMLDivElement>): void => {
    const root = event.currentTarget;
    const at = event.target;
    // Only our own titles: an accordion inside an answer looks after itself.
    if (!(at instanceof HTMLElement) || !at.matches(TITLE) || at.closest(".anwyn-accordion") !== root) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const titles = [...root.querySelectorAll<HTMLButtonElement>(TITLE)].filter(
      (title) => title.closest(".anwyn-accordion") === root,
    );
    const to = moveTo(
      event.key,
      titles.findIndex((title) => title === at),
      titles.map((title) => title.disabled),
    );
    if (to === null) return;
    event.preventDefault();
    titles[to].focus();
  };

  return (
    <div
      {...rest}
      className={cx("anwyn-accordion", className)}
      data-anwyn-theme={theme}
      data-anwyn-instant={instant || undefined}
      onKeyDown={both(onKeyDown, move)}
    >
      {items.map((item, i) => (
        <Row
          key={item.id}
          item={item}
          id={`${id}-${i}`}
          open={open.includes(item.id)}
          level={headingLevel}
          onPress={(title) => press(title, item.id)}
          onFound={() => find(item.id)}
        />
      ))}
    </div>
  );
}
