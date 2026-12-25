import { useEffect, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { srOnly } from "../internal/sr-only";
import { isDrawn, Picture } from "./pictures";
import type { EmptyProps } from "./types";

/** An empty place that shows what will be there, and the way to fill it. */
export function Empty({
  title,
  text,
  action,
  picture = "list",
  live = false,
  theme = "auto",
  className,
  ...rest
}: EmptyProps): ReactElement {
  // A live region is only read when something arrives in it after it's there.
  const [told, setTold] = useState(false);
  useEffect(() => {
    if (!live) return;
    const timer = setTimeout(() => setTold(true), 100);
    return () => clearTimeout(timer);
  }, [live]);
  // New words come in where the old ones were.
  const key = typeof title === "string" ? title : undefined;

  return (
    <div {...rest} className={cx("anwyn-empty", className)} data-anwyn-theme={theme}>
      {picture === null ? null : (
        <div key={isDrawn(picture) ? picture : "own"} className="anwyn-empty-picture">
          {isDrawn(picture) ? <Picture name={picture} /> : picture}
        </div>
      )}
      <div key={key} className="anwyn-empty-words">
        <p className="anwyn-empty-title">{title}</p>
        {text === undefined ? null : <p className="anwyn-empty-text">{text}</p>}
      </div>
      {action === undefined ? null : <div className="anwyn-empty-action">{action}</div>}
      {live ? (
        <div role="status" style={srOnly}>
          {told ? (
            <>
              {title} {text}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
