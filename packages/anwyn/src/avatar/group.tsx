import {
  Children,
  Fragment,
  isValidElement,
  useRef,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import { LABELS } from "./labels";
import type { AvatarGroupProps } from "./types";
import { useFit } from "./use-fit";
import { useSpread } from "./use-spread";

/** The children one by one, those in a fragment too. */
const facesIn = (children: ReactNode): ReactNode[] =>
  Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? facesIn(child.props.children)
      : [child],
  );

const place = (index: number): CSSProperties => ({ "--anwyn-avatar-n": index }) as CSSProperties;

/** About how long the number is, in figures, for the size it's written in. */
const long = (count: string): CSSProperties =>
  ({ "--anwyn-avatar-long": count.replace(/[.,]/g, "").length + (/[.,]/.test(count) ? 0.5 : 0) }) as CSSProperties;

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
  style,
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
  const wanted = all <= room + 1 ? faces : faces.slice(0, room);
  const fit = useFit(root, { faces: wanted.length, more: all > wanted.length });
  const shown = fit ? wanted.slice(0, fit.faces) : wanted;
  const more = all - shown.length;
  const { tapped, tap, measure, forget } = useSpread(root, shown.length - (more ? 0 : 1));
  // With everybody shown the button has gone, and the keyboard stays with the group.
  const asked = useRef(false);
  const ask = (event: MouseEvent): void => {
    asked.current = document.activeElement === event.currentTarget;
    onMore?.();
  };
  useIsoLayoutEffect(() => {
    if (asked.current && !more) root.current?.focus({ preventScroll: true });
    asked.current = false;
  }, [more]);
  const number = words.count(more);
  const count = (
    <span aria-hidden="true" style={long(number)}>
      {number}
    </span>
  );
  const tight = fit ? ({ "--anwyn-avatar-tight": `${fit.tight}px` } as CSSProperties) : undefined;

  return (
    <div
      role="group"
      aria-label={label}
      tabIndex={onMore ? -1 : undefined}
      {...rest}
      ref={merged}
      className={cx("anwyn-avatar-group", className)}
      style={{ ...style, ...tight }}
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
        <span className="anwyn-avatar-place" data-anwyn-more="" style={place(shown.length)}>
          {onMore ? (
            <button type="button" className="anwyn-avatar-more" aria-label={words.more(more)} onClick={ask}>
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
