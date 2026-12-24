import {
  Children,
  Fragment,
  isValidElement,
  useRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { LABELS } from "./labels";
import type { AvatarGroupProps } from "./types";
import { useSpread } from "./use-spread";

/** The children one by one, those in a fragment too. */
const facesIn = (children: ReactNode): ReactNode[] =>
  Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? facesIn(child.props.children)
      : [child],
  );

const place = (index: number): CSSProperties => ({ "--anwyn-avatar-n": index }) as CSSProperties;

/** People in a row, each cut to fit round the one before. Pointed at, the row spreads so every face can be seen. */
export function AvatarGroup({
  children,
  max = 4,
  total,
  label,
  onMore,
  labels,
  theme = "auto",
  className,
  ref,
  onPointerEnter,
  onPointerLeave,
  onPointerUp,
  onFocus,
  onBlur,
  ...rest
}: AvatarGroupProps): ReactElement {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const faces = facesIn(children);
  const all = Math.max(faces.length, Math.floor(total ?? 0));
  const room = Math.max(1, Math.floor(max));
  // One more than there's room for would only be a "+1" in the place of a face.
  const shown = all <= room + 1 ? faces : faces.slice(0, room);
  const more = all - shown.length;
  const { tapped, tap, measure, forget } = useSpread(root, shown.length - (more ? 0 : 1));
  const count = <span aria-hidden="true">{words.count(more)}</span>;

  return (
    <div
      role="group"
      aria-label={label}
      {...rest}
      ref={merged}
      className={cx("anwyn-avatar-group", className)}
      data-anwyn-theme={theme}
      data-anwyn-spread={tapped ? "" : undefined}
      onPointerEnter={both(onPointerEnter, measure)}
      onPointerLeave={both(onPointerLeave, forget)}
      onPointerUp={both(onPointerUp, (event) => {
        if (event.pointerType !== "touch") return;
        measure();
        tap();
      })}
      onFocus={both(onFocus, measure)}
      onBlur={both(onBlur, forget)}
    >
      {shown.map((face, i) => (
        <span key={isValidElement(face) ? face.key : i} className="anwyn-avatar-place" style={place(i)}>
          {face}
        </span>
      ))}
      {more ? (
        <span className="anwyn-avatar-place" style={place(shown.length)}>
          {onMore ? (
            <button type="button" className="anwyn-avatar-more" aria-label={words.more(more)} onClick={() => onMore()}>
              {count}
            </button>
          ) : (
            <span className="anwyn-avatar-more" role="img" aria-label={words.more(more)}>
              {count}
            </span>
          )}
        </span>
      ) : null}
    </div>
  );
}
