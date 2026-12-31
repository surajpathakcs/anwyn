import type { CSSProperties, ReactElement } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { Frame } from "./frame";
import { Row } from "./row";
import { hasPicture } from "./shape";
import type { PeekProps } from "./types";
import { usePeek } from "./use-peek";

/** A list of work. Point at a line and its picture comes to your hand. */
export function Peek({
  items,
  label,
  as = "a",
  render,
  size,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: PeekProps): ReactElement {
  const peek = usePeek(items);
  const merged = useMergedRefs(ref, peek.refs.root);
  const thumbs = items.some((item) => hasPicture(item, peek.failed));

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-peek", className)}
      style={size ? ({ "--anwyn-peek-size": size, ...style } as CSSProperties) : style}
      data-anwyn-theme={theme}
    >
      <ul role="list" className="anwyn-peek-list" aria-label={label} {...peek.list}>
        {items.map((item) => (
          <Row
            key={item.id}
            item={item}
            link={render ?? as}
            on={peek.on?.id === item.id}
            thumbs={thumbs}
            picture={hasPicture(item, peek.failed)}
            fill={peek.near && peek.compact && hasPicture(item, peek.failed)}
            onFail={peek.fail}
          />
        ))}
      </ul>
      <Frame
        frame={peek.refs.frame}
        card={peek.refs.card}
        slides={peek.slides}
        shown={peek.shown}
        folded={peek.folded}
        filled={peek.near && !peek.compact}
        sizes={size ?? "18em"}
        onFail={peek.fail}
      />
    </div>
  );
}
