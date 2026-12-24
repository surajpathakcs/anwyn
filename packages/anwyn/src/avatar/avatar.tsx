import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useIsoLayoutEffect } from "../internal/ref";
import { initialsOf, tintOf } from "./initials";
import { Photo } from "./photo";
import type { AvatarProps } from "./types";

/** A person: their initials at once, on a quiet colour of their own, and their photo over them when it's ready. */
export function Avatar({
  name,
  src,
  status,
  statusLabel,
  shape = "circle",
  theme = "auto",
  className,
  ...rest
}: AvatarProps): ReactElement {
  // True once the initials have been on the screen: from then on, a photo fades in over them.
  const met = useRef(false);
  useIsoLayoutEffect(() => {
    met.current = true;
  }, []);
  const known = name.trim();
  const initials = initialsOf(name);
  const said = [known, status && (statusLabel ?? status)].filter(Boolean).join(", ");
  return (
    <span
      {...(said ? { role: "img", "aria-label": said } : { "aria-hidden": true })}
      {...rest}
      className={cx("anwyn-avatar", className)}
      data-anwyn-theme={theme}
      data-anwyn-shape={shape}
      data-anwyn-tint={known ? tintOf(name) : undefined}
      data-anwyn-status={status}
    >
      <span className="anwyn-avatar-face" aria-hidden="true">
        {src ? <Photo key={src} src={src} met={met} /> : null}
        {initials ? (
          // A server and a browser may disagree on where a rare letter ends.
          <span className="anwyn-avatar-initials" suppressHydrationWarning>
            {initials}
          </span>
        ) : (
          <svg className="anwyn-avatar-initials" viewBox="0 0 40 40" fill="currentColor">
            <circle cx="20" cy="15.5" r="6.5" />
            <path d="M6.5 40c0-9 5.6-14 13.5-14s13.5 5 13.5 14Z" />
          </svg>
        )}
      </span>
      {status ? <span className="anwyn-avatar-status" aria-hidden="true" /> : null}
    </span>
  );
}
