import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
} from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { moveTo } from "../internal/tab-keys";
import type { PanelsProps } from "./types";
import { useRest } from "./use-rest";

/**
 * A row of tall photos with one open. Another opens like a window: its photo keeps its place and its size, and only the
 * opening widens.
 */
export function Panels({
  items,
  label,
  value,
  defaultValue,
  onValueChange,
  openOn = "hover",
  className,
  style,
  ...rest
}: PanelsProps): ReactElement {
  const id = useDomId("anwyn-panels");
  const list = useRef<HTMLUListElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const wait = useRest();
  const open = Math.max(
    0,
    items.findIndex((item) => item.id === (value ?? own)),
  );

  // A closing panel can't keep the focus inside it, so its own button takes it.
  useLayoutEffect(() => {
    const words = document.activeElement?.closest(".anwyn-panels-words[inert]");
    if (!words || !list.current?.contains(words)) return;
    words.parentElement?.querySelector("button")?.focus({ preventScroll: true });
  }, [open]);

  const choose = (index: number): void => {
    wait.cancel();
    if (index === open) return;
    setOwn(items[index].id);
    onValueChange?.(items[index].id);
  };
  const onPointerEnter = (event: PointerEvent, index: number): void => {
    if (openOn === "hover" && event.pointerType === "mouse") wait.start(() => choose(index));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    // On a phone the panels lie one above the other, so up and down work too.
    const key = { ArrowDown: "ArrowRight", ArrowUp: "ArrowLeft" }[event.key];
    const to = moveTo(key ?? event.key, index, items.length, key === undefined && rtl);
    if (to === null) return;
    event.preventDefault();
    list.current?.querySelectorAll<HTMLElement>(".anwyn-panels-panel > button")[to].focus();
  };

  return (
    <div
      {...rest}
      className={cx("anwyn-panels", className)}
      style={{ "--anwyn-panels-others": Math.max(0, items.length - 1), ...style } as CSSProperties}
    >
      <div className="anwyn-panels-in">
        <ul ref={list} aria-label={label} role="list">
          {items.map((item, i) => (
            <li
              key={item.id}
              className="anwyn-panels-panel"
              data-open={i === open ? "" : undefined}
              onPointerEnter={(event) => onPointerEnter(event, i)}
              onPointerLeave={wait.cancel}
            >
              <img src={item.src} alt={item.alt} draggable={false} style={{ objectPosition: item.position }} />
              <button
                type="button"
                aria-expanded={i === open}
                aria-controls={`${id}-${i}`}
                onClick={() => choose(i)}
                onKeyDown={(event) => onKeyDown(event, i)}
              >
                <span>{item.title}</span>
              </button>
              <div id={`${id}-${i}`} className="anwyn-panels-words" inert={i !== open}>
                <p className="anwyn-panels-title" aria-hidden="true">
                  {item.title}
                </p>
                {item.detail === undefined ? null : <div className="anwyn-panels-detail">{item.detail}</div>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
