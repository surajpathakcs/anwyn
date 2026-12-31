import { useRef, type PointerEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import type { BentoProps } from "./types";
import { useLight } from "./use-light";

/** A grid of cards of different sizes under one light, which follows the mouse along their edges. */
export function Bento({ theme = "auto", className, ref, onPointerMove, children, ...rest }: BentoProps): ReactElement {
  const grid = useRef<HTMLUListElement>(null);
  const merged = useMergedRefs(grid, ref);
  const light = useLight(grid);
  const move = (event: PointerEvent<HTMLUListElement>): void => {
    onPointerMove?.(event);
    light(event);
  };
  return (
    <div className="anwyn-bento-room">
      <div className="anwyn-bento-in">
        <ul
          role="list"
          {...rest}
          ref={merged}
          className={cx("anwyn-bento", className)}
          data-anwyn-theme={theme}
          onPointerMove={move}
        >
          {children}
        </ul>
      </div>
    </div>
  );
}
