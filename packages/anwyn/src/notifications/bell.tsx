import { useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import type { BellProps } from "./types";

const name = (count: number): string => (count > 0 ? `Notifications, ${count} unread` : "Notifications");

/** A bell with a count that rolls, and nods once when the count grows. */
export function Bell({ count, max = 99, labels, theme = "auto", className, ...rest }: BellProps): ReactElement {
  const now = Math.max(0, Math.floor(count) || 0);
  const [shown, setShown] = useState({ count: now, nods: 0, way: "" });
  if (shown.count !== now) {
    const up = now > shown.count;
    setShown({ count: now, nods: shown.nods + (up ? 1 : 0), way: up ? "up" : "down" });
  }
  const text = now > max ? `${max}+` : `${now}`;
  return (
    <button
      type="button"
      aria-label={(labels?.bell ?? name)(now)}
      {...rest}
      className={cx("anwyn-bell", className)}
      data-anwyn-theme={theme}
    >
      {/* A new key starts the nod again. */}
      <svg key={shown.nods} viewBox="0 0 24 24" aria-hidden="true" data-nod={shown.nods > 0 || undefined}>
        <path d="M6 10a6 6 0 0 1 12 0c0 4 1.500 5.500 2 6.500H4c.500-1 2-2.500 2-6.500zM10 19.500a2 2 0 0 0 4 0" />
      </svg>
      {now > 0 ? (
        <span className="anwyn-bell-count" aria-hidden="true">
          <span key={text} data-way={shown.way || undefined}>
            {text}
          </span>
        </span>
      ) : null}
    </button>
  );
}
