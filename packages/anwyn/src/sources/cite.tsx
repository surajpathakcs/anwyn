import { useRef, useState, type FocusEvent, type KeyboardEvent, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Card } from "./card";
import { useAround, useLit, useOrder } from "./context";
import { sayNumbers } from "./numbers";
import type { CiteProps, Source } from "./types";
import { usePanel } from "./use-panel";

const Arrow = ({ d }: { d: string }): ReactElement => (
  <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** A small number in the text. It opens what the words before it stand on. */
export function Cite({ id, ids = id === undefined ? [] : [id], ref, className, ...rest }: CiteProps): ReactElement {
  const around = useAround();
  const store = around?.store;
  const panelId = useDomId("anwyn-source");
  const mark = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const shell = useRef<HTMLSpanElement>(null);
  const setButton = useMergedRefs(ref, button);
  /** The source shown, by id: numbers that stream in before it move it along. */
  const [picked, setPicked] = useState<string>();
  /** The focus is in here. React doesn't hear the blur of what it takes out itself. */
  const held = useRef(false);
  const panel = usePanel(button, shell, store);

  useOrder(store);
  const known = new Map<string, Source>();
  for (const one of ids) {
    const source = around?.byId.get(one);
    if (source) known.set(one, source);
  }
  for (const one of known.keys()) store?.meet(one);
  const order = store?.soFar() ?? [];
  const numbered = [...known.values()].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  // Ids may hold anything, so they're kept apart by JSON.
  const key = JSON.stringify(numbered.map((source) => source.id));
  useIsoLayoutEffect(() => {
    if (mark.current && key !== "[]") return store?.add(mark.current, JSON.parse(key) as string[]);
  }, [store, key]);

  const isLit = useLit(store, "list", [...known.keys()]);
  const isGone = !around || numbered.length === 0;
  const shown = Math.max(
    0,
    numbered.findIndex((source) => source.id === picked),
  );
  if (panel.isHere && !isGone && picked !== numbered[shown].id) setPicked(numbered[shown].id);

  // The source was taken away: the focus stays where the number was, and comes back with it.
  useIsoLayoutEffect(() => {
    if (isGone && panel.isOpen) panel.close();
    if (isGone && held.current && document.activeElement === document.body)
      mark.current?.focus({ preventScroll: true });
    else if (!isGone && document.activeElement === mark.current) button.current?.focus({ preventScroll: true });
  });
  const hold = {
    onFocus: () => {
      held.current = true;
    },
    onBlur: (event: FocusEvent) => {
      if (document.activeElement !== event.target) held.current = false;
    },
  };

  if (isGone)
    return (
      <span ref={mark} className="anwyn-sources-mark" tabIndex={-1} {...hold}>
        <span className="anwyn-sources-missing" aria-hidden="true" />
        <span style={srOnly}>({around?.labels.missing ?? "Source not found"})</span>
      </span>
    );

  const { labels } = around;
  const count = numbered.length;
  const numbers = sayNumbers(numbered.map((source) => order.indexOf(source.id) + 1));
  const titles = numbered.map((source) => source.title);
  const turn = (by: number): void => setPicked(numbered[Math.min(count - 1, Math.max(0, shown + by))].id);
  const point = (on: boolean): void => store?.light("text", on ? [...known.keys()] : []);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!panel.isOpen || count < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    turn((event.key === "ArrowRight") !== isRtl ? 1 : -1);
  };

  return (
    <span
      ref={mark}
      className="anwyn-sources-mark"
      onPointerEnter={(event) => {
        if (event.pointerType === "touch") return;
        point(true);
        panel.over();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "touch") return;
        point(false);
        panel.out();
      }}
      onFocus={() => {
        hold.onFocus();
        point(true);
      }}
      onBlur={(event) => {
        hold.onBlur(event);
        point(false);
      }}
      onKeyDown={onKeyDown}
    >
      {/* Holds the number to the word before it: only a space that never breaks does, before a button. */}
      <span className="anwyn-sources-tie">{"\u00a0"}</span>
      <button
        aria-label={labels.cite(numbers, titles)}
        {...rest}
        ref={setButton}
        type="button"
        className={cx("anwyn-sources-cite", className)}
        aria-expanded={panel.isOpen}
        aria-controls={panel.isHere ? panelId : undefined}
        data-anwyn-lit={isLit || panel.isOpen ? "" : undefined}
        onClick={both(rest.onClick, (event) => panel.press(event.detail === 0))}
        onFocus={both(rest.onFocus, panel.focus)}
      >
        {numbers}
      </button>
      {panel.isHere && (
        <span
          ref={shell}
          id={panelId}
          popover="manual"
          role="group"
          aria-label={titles[shown]}
          className="anwyn-sources-panel"
          data-anwyn-state={panel.isOpen ? "open" : "leaving"}
        >
          {count > 1 && (
            <span className="anwyn-sources-turn">
              <span aria-live="polite">{labels.place(shown + 1, count)}</span>
              <button type="button" aria-label={labels.previous} aria-disabled={shown === 0} onClick={() => turn(-1)}>
                <Arrow d="M9.75 4 5.75 8l4 4" />
              </button>
              <button
                type="button"
                aria-label={labels.next}
                aria-disabled={shown === count - 1}
                onClick={() => turn(1)}
              >
                <Arrow d="m6.25 4 4 4-4 4" />
              </button>
            </span>
          )}
          {/* All in one place, so it's as tall as the tallest and turning moves nothing. */}
          <span className="anwyn-sources-cards">
            {numbered.map((source, i) => (
              <Card key={source.id} source={source} isShown={i === shown} />
            ))}
          </span>
        </span>
      )}
    </span>
  );
}
