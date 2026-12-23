import { useEffect, useRef, useState, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { Tree, useTreeId, type Opening } from "./tree";
import type { ContextMenuProps } from "./types";

/** How long a finger rests to ask for the menu, and how far it may wander meanwhile. */
const HOLD = 500;
const WANDER = 8;

/** A menu for an area, from a right click, a long press, Shift F10 or the menu key. */
export function ContextMenu({
  items,
  label,
  children,
  theme = "auto",
  menuClassName,
  className,
  ...rest
}: ContextMenuProps): ReactElement {
  const id = useTreeId();
  const [opening, setOpening] = useState<Opening | null>(null);
  const hold = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  /** Set by a long press, so that the click that may follow does nothing. */
  const held = useRef(false);

  const drop = (): void => {
    if (hold.current) clearTimeout(hold.current.timer);
    hold.current = null;
  };
  useEffect(() => drop, []);

  const at = (x: number, y: number, from: HTMLElement, focus: Opening["focus"], press?: Opening["press"]): void =>
    setOpening({ anchor: { left: x, top: y, width: 0, height: 0 }, from, focus, press });
  const byKeys = (from: HTMLElement): void => {
    const box = from.getBoundingClientRect();
    at(box.left + box.width / 2, box.top + box.height / 2, from, "first");
  };
  const focused = (fallback: HTMLElement): HTMLElement =>
    document.activeElement instanceof HTMLElement && fallback.contains(document.activeElement)
      ? document.activeElement
      : fallback;

  return (
    <>
      <div
        tabIndex={0}
        {...rest}
        className={cx("anwyn-menu-area", className)}
        onContextMenu={both(rest.onContextMenu, (event) => {
          event.preventDefault();
          drop();
          const press = event.button === 2 ? { x: event.clientX, y: event.clientY, time: event.timeStamp } : undefined;
          if (event.clientX === 0 && event.clientY === 0) byKeys(focused(event.currentTarget));
          else at(event.clientX, event.clientY, focused(event.currentTarget), "none", press);
        })}
        onKeyDown={both(rest.onKeyDown, (event) => {
          if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
          event.preventDefault();
          byKeys(focused(event.currentTarget));
        })}
        onPointerDown={both(rest.onPointerDown, (event) => {
          held.current = false;
          drop();
          if (event.pointerType === "mouse") return;
          const { clientX: x, clientY: y, currentTarget } = event;
          const timer = setTimeout(() => {
            held.current = true;
            at(x, y, currentTarget, "none");
          }, HOLD);
          hold.current = { x, y, timer };
        })}
        onPointerMove={both(rest.onPointerMove, (event) => {
          const from = hold.current;
          if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > WANDER) drop();
        })}
        onPointerUp={both(rest.onPointerUp, drop)}
        onPointerCancel={both(rest.onPointerCancel, drop)}
        onClickCapture={both(rest.onClickCapture, (event) => {
          if (!held.current) return;
          held.current = false;
          event.preventDefault();
          event.stopPropagation();
        })}
      >
        {children}
      </div>
      <Tree
        base={id}
        items={items}
        label={label}
        align="start"
        gap={2}
        theme={theme}
        className={menuClassName}
        opening={opening}
        onClose={() => setOpening(null)}
      />
    </>
  );
}
