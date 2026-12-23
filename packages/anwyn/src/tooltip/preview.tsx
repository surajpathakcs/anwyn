import type { ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import type { PreviewProps } from "./types";
import { usePopup } from "./use-popup";

/** A link that shows a card of where it leads. The card is for the eyes only: the link stays a plain link. */
export function Preview({
  href,
  title,
  description,
  image,
  site,
  as: Link = "a",
  children,
  theme = "auto",
  className,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  onClick,
  onFocus,
  onBlur,
  ...rest
}: PreviewProps): ReactElement {
  const { box, popup } = usePopup({ kind: "card", delay: 300, side: "top", gap: 10 });

  return (
    <>
      <Link
        {...rest}
        href={href}
        className={cx("anwyn-preview-link", className)}
        onPointerEnter={both(onPointerEnter, (event) => popup.current?.over(event.currentTarget, event))}
        onPointerMove={both(onPointerMove, (event) => popup.current?.lean(event.clientX))}
        onPointerLeave={both(onPointerLeave, () => popup.current?.out())}
        onPointerDown={both(onPointerDown, () => popup.current?.press())}
        onClick={both(onClick, () => popup.current?.hide())}
        onFocus={both(onFocus, (event) => popup.current?.focus(event.currentTarget))}
        onBlur={both(onBlur, () => popup.current?.blur())}
      >
        {children}
      </Link>
      <span
        ref={box}
        popover="manual"
        aria-hidden="true"
        className="anwyn-preview"
        data-anwyn-theme={theme}
        onPointerEnter={() => popup.current?.hold()}
        onPointerLeave={() => popup.current?.out()}
      >
        <Link href={href} tabIndex={-1} className="anwyn-preview-card" onClick={() => popup.current?.hide()}>
          {image ? <img src={image} alt="" loading="lazy" /> : null}
          <span className="anwyn-preview-words">
            <strong>{title}</strong>
            {description ? <span>{description}</span> : null}
            {site ? <small>{site}</small> : null}
          </span>
        </Link>
      </span>
    </>
  );
}
