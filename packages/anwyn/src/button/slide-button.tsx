import { useEffect, useRef, type MouseEvent, type ReactElement } from "react";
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
  labels,
  theme = "auto",
  ref,
  className,
  ...rest
}: SlideButtonProps): ReactElement {
  const track = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(track, ref);
  const work = useWork();
  const confirm = (): void => work.follow(Promise.resolve(onConfirm()));
  const { handlers, place } = useSlide(track, () => work.running.current, confirm);

  // The result has been shown: the knob goes home.
  useEffect(() => {
    if (work.status === "idle") place(0);
  }, [work.status, place]);

  // Keys, screen readers and voices press the knob instead of dragging it.
  const click = (event: MouseEvent): void => {
    if (event.detail !== 0 || work.running.current) return;
    place(1);
    confirm();
  };

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-button-slide", className)}
      data-anwyn-theme={theme}
      data-anwyn-state={work.status}
    >
      <span className="anwyn-button-trail" />
      <span className="anwyn-button-slide-words" aria-hidden="true">
        <span>{children}</span>
      </span>
      <Shell
        {...handlers}
        onClick={click}
        theme={theme}
        state={work.status}
        aria-label={children}
        aria-disabled={work.status === "busy" || undefined}
        className="anwyn-button-knob"
      >
        <span className="anwyn-button-words">
          <svg viewBox="0 0 24 24" focusable="false">
            <path d="M5 12H19M13 6l6 6-6 6" />
          </svg>
        </span>
        <Mark />
      </Shell>
      <Announce status={work.status} labels={labels} />
    </div>
  );
}
