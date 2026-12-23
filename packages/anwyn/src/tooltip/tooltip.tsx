import { cloneElement, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import type { TooltipProps } from "./types";
import { usePopup } from "./use-popup";

/** A word of help beside an element, on hover and on keyboard focus. Never on a tap. */
export function Tooltip({
  content,
  children,
  side = "top",
  delay = 450,
  shortcut,
  className,
  theme = "auto",
}: TooltipProps): ReactElement {
  const id = useDomId("anwyn-tooltip");
  const { box, popup } = usePopup({ kind: "tip", delay: Math.max(0, delay), side, gap: 8 });
  const theirs = children.props;

  return (
    <>
      {cloneElement(children, {
        "aria-describedby": cx(theirs["aria-describedby"], id),
        onPointerEnter: both(theirs.onPointerEnter, (event) => popup.current?.over(event.currentTarget, event)),
        onPointerLeave: both(theirs.onPointerLeave, () => popup.current?.out()),
        onPointerDown: both(theirs.onPointerDown, () => popup.current?.press()),
        onClick: both(theirs.onClick, () => popup.current?.hide()),
        onFocus: both(theirs.onFocus, (event) => popup.current?.focus(event.currentTarget)),
        onBlur: both(theirs.onBlur, () => popup.current?.blur()),
      })}
      {/* Always here, so the description can be read before it's ever shown. */}
      <span
        ref={box}
        id={id}
        role="tooltip"
        popover="manual"
        className={cx("anwyn-tooltip", className)}
        data-anwyn-theme={theme}
        onPointerEnter={() => popup.current?.hold()}
        onPointerLeave={() => popup.current?.out()}
      >
        <span className="anwyn-tooltip-words">
          {content}
          {shortcut ? (
            <span className="anwyn-tooltip-keys">
              {shortcut
                .split(" ")
                .filter(Boolean)
                .map((key, i) => (
                  <kbd key={i}>{key}</kbd>
                ))}
            </span>
          ) : null}
        </span>
      </span>
    </>
  );
}
