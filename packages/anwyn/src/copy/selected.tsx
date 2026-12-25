import { useRef, type ReactElement, type RefObject } from "react";
import { followAnchor, viewSize } from "../internal/follow-anchor";
import { watchOutside } from "../internal/outside";
import { place } from "../internal/place";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";

interface SelectedProps {
  id: string;
  text: string;
  words: string;
  button: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}

/** What couldn't be copied, laid out and already selected. */
export function Selected({ id, text, words, button, onClose }: SelectedProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const close = useLatest(onClose);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    const anchor = button.current;
    if (!el || !anchor) return;
    if ("showPopover" in el) el.showPopover();
    const stop = followAnchor({
      anchor,
      panel: el,
      onAway: () => undefined,
      lay: () => {
        const at = place({
          anchor: anchor.getBoundingClientRect(),
          size: { width: el.offsetWidth, height: el.offsetHeight },
          view: viewSize(),
          side: "bottom",
          align: "center",
          gap: 8,
          least: 100,
          rtl: false,
        });
        el.style.left = `${at.left}px`;
        el.style.top = `${at.top}px`;
      },
    });
    area.current?.focus({ preventScroll: true });
    area.current?.select();
    return stop;
  }, [button, text]);

  // A finger on the bare page takes no focus away on an iPhone.
  useIsoLayoutEffect(
    () =>
      watchOutside({
        inside: () => [ref.current, button.current],
        onLeave: () => area.current?.blur(),
        onEscape: () => undefined,
      }),
    [button],
  );

  // Taken away from around the focus, as when the value changes: the button has it.
  useIsoLayoutEffect(() => {
    const at = area;
    const to = button;
    return () => {
      if (document.activeElement === at.current) to.current?.focus({ preventScroll: true });
    };
  }, [button]);

  return (
    <div ref={ref} popover="manual" className="anwyn-copy-selected">
      <label htmlFor={id}>{words}</label>
      <textarea
        ref={area}
        id={id}
        readOnly
        rows={Math.min(4, text.split("\n").length + (text.length > 30 ? 1 : 0))}
        value={text}
        onKeyDown={(event) => {
          if (event.key !== "Escape" && event.key !== "Tab") return;
          // A Tab carries on from the button; Escape stops here, so a dialog around stays open.
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
          }
          button.current?.focus({ preventScroll: true });
        }}
        onBlur={() => {
          // Once the press that took the focus has put it somewhere.
          setTimeout(() => {
            if (document.activeElement === area.current) return;
            if (document.activeElement === document.body) button.current?.focus({ preventScroll: true });
            close.current();
          });
        }}
      />
    </div>
  );
}
