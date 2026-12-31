// One line of the list: a link, a button, or plain words.
import type { ElementType, ReactElement } from "react";
import { Linked, type LinkWith } from "../internal/linked";
import { srOnly } from "../internal/sr-only";
import { Picture } from "./picture";
import type { PeekItem } from "./types";

export function Row({
  item,
  link: made,
  on,
  thumbs,
  picture,
  fill,
  onFail,
}: {
  item: PeekItem;
  link: LinkWith;
  on: boolean;
  /** Whether rows keep a place for a thumb. */
  thumbs: boolean;
  /** Whether this row has a picture. */
  picture: boolean;
  /** Whether to put it in the thumb yet. */
  fill: boolean;
  onFail: (src: string) => void;
}): ReactElement {
  const link = item.href !== undefined;
  const Root: ElementType = link ? Linked : item.onSelect ? "button" : "div";
  return (
    <li className="anwyn-peek-row" data-anwyn-peek-row="" data-anwyn-on={on ? "" : undefined}>
      <Root
        {...(link ? { with: made, href: item.href } : item.onSelect ? { type: "button" } : {})}
        className="anwyn-peek-hit"
        onClick={item.onSelect}
      >
        {thumbs && (
          <span className="anwyn-peek-thumb" aria-hidden="true" inert data-anwyn-none={picture ? undefined : ""}>
            {fill && (item.image ? <Picture image={item.image} sizes="4em" onFail={onFail} /> : item.media)}
          </span>
        )}
        <span className="anwyn-peek-words">
          <span className="anwyn-peek-title">{item.title}</span>
          {item.note !== undefined && item.note !== null && <span className="anwyn-peek-note">{item.note}</span>}
        </span>
        {item.meta !== undefined && item.meta !== null && <span className="anwyn-peek-meta">{item.meta}</span>}
        {item.image?.alt ? <span style={srOnly}> {item.image.alt}</span> : null}
      </Root>
    </li>
  );
}
