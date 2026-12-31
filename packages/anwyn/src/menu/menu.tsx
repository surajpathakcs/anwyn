import { cloneElement, useState, type ReactElement } from "react";
import { both } from "../internal/both";
import { useClickType } from "../internal/click-type";
import { Tree, useTreeId, type Opening } from "./tree";
import type { MenuProps } from "./types";

/** A menu from a button. */
export function Menu({ items, trigger, label, align = "start", theme = "auto", className }: MenuProps): ReactElement {
  const id = useTreeId();
  const [opening, setOpening] = useState<Opening | null>(null);
  const theirs = trigger.props;
  const click = useClickType();
  const at = (el: HTMLElement, focus: Opening["focus"], press?: Opening["press"]): Opening => ({
    anchor: el.getBoundingClientRect(),
    from: el,
    focus,
    press,
  });

  // The focus is in the menu, which is about to be hidden.
  const close = (el: HTMLElement): void => {
    el.focus({ preventScroll: true });
    setOpening(null);
  };

  return (
    <>
      {cloneElement(trigger, {
        "aria-haspopup": "menu",
        "aria-expanded": opening !== null,
        "aria-controls": opening ? `${id}-0` : undefined,
        onPointerDown: both(theirs.onPointerDown, (event) => {
          click.onPointerDown(event);
          if (event.pointerType !== "mouse" || event.button !== 0 || event.ctrlKey) return;
          // Keeps the focus where the menu puts it.
          event.preventDefault();
          const press = { x: event.clientX, y: event.clientY, time: event.timeStamp };
          if (opening) close(event.currentTarget);
          else setOpening(at(event.currentTarget, "none", press));
        }),
        onClick: both(theirs.onClick, (event) => {
          // A mouse was answered on the way down. A click with no count is the keyboard's.
          if (click.typeOf(event) === "mouse" && event.detail > 0) return;
          if (opening) close(event.currentTarget);
          else setOpening(at(event.currentTarget, event.detail === 0 ? "first" : "none"));
        }),
        onKeyDown: both(theirs.onKeyDown, (event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          setOpening(at(event.currentTarget, event.key === "ArrowDown" ? "first" : "last"));
        }),
      })}
      <Tree
        base={id}
        items={items}
        label={label}
        align={align}
        gap={6}
        theme={theme}
        className={className}
        opening={opening}
        onClose={() => setOpening(null)}
      />
    </>
  );
}
