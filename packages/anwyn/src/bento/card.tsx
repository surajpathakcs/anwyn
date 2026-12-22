import { useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { Sheet } from "./sheet";
import type { BentoCardProps } from "./types";

/** One card of a `Bento`. With `detail`, pressing it opens it to fill the screen. */
export function BentoCard({
  title,
  text,
  children,
  size = "small",
  over = false,
  detail,
  closeLabel = "Close",
  className,
  ref,
  ...rest
}: BentoCardProps): ReactElement {
  const card = useRef<HTMLLIElement>(null);
  const merged = useMergedRefs(card, ref);
  const id = useDomId("anwyn-bento");
  const [open, setOpen] = useState(false);
  const opens = detail !== undefined;

  return (
    <li
      {...rest}
      ref={merged}
      className={cx("anwyn-bento-card", className)}
      data-size={size}
      data-over={over || undefined}
      data-open={open || undefined}
    >
      {children !== undefined ? <div className="anwyn-bento-picture">{children}</div> : null}
      <div className="anwyn-bento-words">
        <h3 id={`${id}-title`}>
          {opens ? (
            <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
              {title}
            </button>
          ) : (
            title
          )}
        </h3>
        {text !== undefined ? <p>{text}</p> : null}
      </div>
      {open ? (
        <Sheet
          card={card}
          labelledBy={`${id}-sheet`}
          closeLabel={closeLabel}
          picture={children}
          onClosed={() => setOpen(false)}
        >
          <h2 id={`${id}-sheet`}>{title}</h2>
          {detail}
        </Sheet>
      ) : null}
    </li>
  );
}
