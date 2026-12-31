import { cloneElement, useRef, type KeyboardEvent, type ReactElement } from "react";
import { both } from "../internal/both";
import { useClickType } from "../internal/click-type";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { isKeyboardFocus, stopsIn } from "./focus";
import type { PopoverProps } from "./types";
import { Around, usePopover } from "./use-popover";

/** Anything you like, beside the button that opened it. It grows from the button's edge, and goes back into it. */
export function Popover({
  children,
  content,
  label,
  side = "bottom",
  align = "center",
  open,
  defaultOpen,
  onOpenChange,
  openOn = "press",
  arrow = false,
  theme = "auto",
  id: ownId,
  className,
  ref,
  ...rest
}: PopoverProps): ReactElement {
  const madeId = useDomId("anwyn-popover");
  const id = ownId ?? madeId;
  const theirs = children.props;
  const buttonId = theirs.id ?? `${madeId}-button`;
  const button = useRef<HTMLElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const click = useClickType();
  const setButton = useMergedRefs(theirs.ref, button);
  const setPanel = useMergedRefs(ref, panel);
  const pop = usePopover({ button, shell, panel }, { open, defaultOpen, onOpenChange, side, align, openOn, arrow });

  const onEscape = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || event.defaultPrevented || !pop.escape()) return;
    // Whatever is around it stays open.
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <>
      {cloneElement(children, {
        ref: setButton,
        id: buttonId,
        // In a form, a button without a type would send it.
        ...(children.type === "button" && !("type" in theirs) ? { type: "button" } : null),
        "aria-haspopup": "dialog",
        "aria-expanded": pop.isOpen,
        "aria-controls": pop.isOpen ? id : undefined,
        onPointerDown: both(theirs.onPointerDown, click.onPointerDown),
        onClick: both(theirs.onClick, (event) => pop.press(click.typeOf(event) === "touch")),
        onKeyDown: both(theirs.onKeyDown, onEscape),
        onPointerEnter: both(theirs.onPointerEnter, (event) => {
          if (event.pointerType !== "touch") pop.over();
        }),
        onPointerLeave: both(theirs.onPointerLeave, (event) => {
          if (event.pointerType !== "touch") pop.out();
        }),
        onFocus: both(theirs.onFocus, (event) => {
          if (isKeyboardFocus(event.currentTarget)) pop.focus();
        }),
      })}
      {/* Moves and grows, while the panel in it scrolls. Always here, so that opening changes nothing beside it. */}
      <div
        ref={shell}
        popover="manual"
        className="anwyn-popover-shell"
        data-anwyn-theme={theme}
        data-anwyn-state={pop.isOpen ? "open" : pop.isHere ? "leaving" : "closed"}
        data-anwyn-hover={openOn === "hover" ? "" : undefined}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") pop.over();
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch") pop.out();
        }}
        onKeyDown={(event) => {
          onEscape(event);
          if (event.key !== "Tab" || event.shiftKey || event.defaultPrevented || !panel.current) return;
          // Past the end. The browser goes on from here, to whatever comes after the button.
          if (event.target === (stopsIn(panel.current).at(-1) ?? panel.current)) pop.passed();
        }}
      >
        <div
          role="dialog"
          tabIndex={-1}
          aria-label={label}
          aria-labelledby={label === undefined ? buttonId : undefined}
          {...rest}
          ref={setPanel}
          id={id}
          className={cx("anwyn-popover", className)}
          data-anwyn-theme={theme}
        >
          <Around value={pop.isOpen}>
            {pop.isFilled ? (typeof content === "function" ? content(pop.close) : content) : null}
          </Around>
        </div>
        {arrow ? (
          <svg className="anwyn-popover-arrow" viewBox="0 0 16 8" focusable="false" aria-hidden="true">
            <path d="M0 0 6.6 6.4Q8 7.7 9.4 6.4L16 0Z" />
          </svg>
        ) : null}
      </div>
    </>
  );
}
