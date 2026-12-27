import { useState, type CSSProperties, type MouseEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { petals } from "./burst";
import { Shell } from "./shell";
import type { LikeButtonProps } from "./types";

const HEART = "M12 19.5S4.5 15 4.5 9.6A4.1 4.1 0 0 1 12 7.3a4.1 4.1 0 0 1 7.5 2.3C19.5 15 12 19.5 12 19.5Z";

/** A heart that fills when it's pressed and lets a few petals go. */
export function LikeButton({
  liked,
  onLikedChange,
  count,
  label = "Like",
  variant = "soft",
  className,
  onClick,
  ...rest
}: LikeButtonProps): ReactElement {
  // Petals are for the press, not for a page that opens on something already liked.
  const [burst, setBurst] = useState(0);
  const press = (event: MouseEvent<HTMLButtonElement>): void => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (!liked) setBurst(burst + 1);
    onLikedChange(!liked);
  };

  return (
    <Shell
      aria-pressed={liked}
      aria-label={count === undefined ? label : `${label}, ${count}`}
      {...rest}
      variant={variant}
      className={cx("anwyn-button-like", className)}
      onClick={press}
    >
      <span className="anwyn-button-heart" data-liked={liked} aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d={HEART} />
          <path d={HEART} />
        </svg>
        {liked && burst > 0 ? (
          <span key={burst} className="anwyn-button-petals">
            {petals.map(({ turn, far, size, wait }) => (
              <i
                key={turn}
                style={
                  {
                    "--turn": `${turn}deg`,
                    "--far": `${far}em`,
                    "--size": `${size}em`,
                    "--wait": `${wait}ms`,
                  } as CSSProperties
                }
              />
            ))}
          </span>
        ) : null}
      </span>
      {count === undefined ? null : (
        <span key={count} className="anwyn-button-count" data-rise={burst > 0 || undefined} aria-hidden="true">
          {count}
        </span>
      )}
    </Shell>
  );
}
