import { useEffect, useRef, useState, type MouseEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { Announce } from "./announce";
import { Mark } from "./mark";
import { Shell } from "./shell";
import type { SlideButtonProps } from "./types";
import { useSlide } from "./use-slide";
import { useWork } from "./use-work";

/** For a moment worth meaning: slide the knob to the end. Let go early and it glides home. */
export function SlideButton({
  children,
  onConfirm,
  status,
  labels,
  theme = "auto",
  ref,
  className,
  ...rest
}: SlideButtonProps): ReactElement {
  const track = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(track, ref);
  const work = useWork();
  const shown = status ?? work.status;
  const isBlocked = (): boolean => shown === "busy" || work.running.current;
  const [confirms, setConfirms] = useState(0);
  const confirm = (): void => {
    const result = onConfirm();
    if (status === undefined) work.follow(Promise.resolve(result));
    else setConfirms((n) => n + 1);
  };
  const { handlers, place } = useSlide(track, isBlocked, confirm);

  // Nothing is going on, or no longer: the knob goes home. Also when confirming led to nothing, such as a form that
  // found a mistake. A failure we show ourselves is over in a moment; one that's told to us may stay, so it goes now.
  const isHome = shown === "idle" || status === "failed";
  useEffect(() => {
    if (isHome) place(0);
  }, [isHome, confirms, place]);

  // Keys, screen readers and voices press the knob instead of dragging it.
  const click = (event: MouseEvent): void => {
    if (event.detail !== 0 || isBlocked()) return;
    place(1);
    confirm();
  };

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-button-slide", className)}
      data-anwyn-theme={theme}
      data-anwyn-state={shown}
    >
      <span className="anwyn-button-trail" />
      <span className="anwyn-button-slide-words" aria-hidden="true">
        <span>{children}</span>
      </span>
      <Shell
        {...handlers}
        onClick={click}
        onKeyDown={(event) => {
          // Still held down from before: once is enough, or it would go straight through a failure.
          if (event.repeat && event.key === "Enter") event.preventDefault();
        }}
        theme={theme}
        state={shown}
        aria-label={children}
        aria-disabled={shown === "busy" || undefined}
        className="anwyn-button-knob"
      >
        <span className="anwyn-button-words">
          <svg viewBox="0 0 24 24" focusable="false">
            <path d="M5 12H19M13 6l6 6-6 6" />
          </svg>
        </span>
        <Mark />
      </Shell>
      <Announce status={shown} labels={labels} />
    </div>
  );
}
