import {
  Children,
  isValidElement,
  useEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type ReactElement,
} from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { clamp } from "../internal/math";
import { useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { createPile } from "./engine";
import { DEPTH, lift } from "./pile";
import type { StackProps } from "./types";

/** Looked up, so the ref is typed for any of the three. */
const TAGS: Record<"ul" | "ol" | "div", ElementType> = { ul: "ul", ol: "ol", div: "div" };

/** What card `index` listens to: the next few cards, one scroll animation each, which multiply. */
function timelines(id: string, index: number, count: number): CSSProperties {
  const later = Array.from({ length: Math.min(DEPTH, count - 1 - index) }, (_, k) => index + 1 + k);
  const list = (one: (j: number) => string): string => later.map(one).join(", ") || "none";
  return {
    "--anwyn-stack-names": list(() => "anwyn-stack-back"),
    "--anwyn-stack-veils": list(() => "anwyn-stack-veil"),
    "--anwyn-stack-timelines": list((j) => `--${id}-${j}`),
    "--anwyn-stack-starts": list((j) => `cover calc(100% - var(--anwyn-stack-from-${id}-${j}, 100svh))`),
    "--anwyn-stack-ends": list(
      (j) =>
        `cover calc(100% - var(--anwyn-stack-at-${id}-${j}, calc(var(--anwyn-stack-top) + ${lift(j)} * var(--anwyn-stack-step))))`,
    ),
  } as CSSProperties;
}

/**
 * Cards that pile up as the page scrolls: each stops near the top, and the next slides over it while the one beneath
 * goes back a little and leaves its top edge in sight.
 */
export function Stack({
  children,
  top = "6rem",
  step = "0.75rem",
  scale = 0.94,
  gap = "2rem",
  as = "div",
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: StackProps): ReactElement {
  const id = useDomId("anwyn-stack");
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const still = useReducedMotion();
  const cards = Children.toArray(children);
  const count = cards.length;
  const Tag = TAGS[as];
  const Item: ElementType = as === "div" ? "div" : "li";

  useEffect(() => {
    const el = root.current;
    if (el) return createPile(el, { id, still });
  }, [id, still, count, top, step, gap]);

  return (
    <Tag
      {...rest}
      ref={merged}
      // Safari drops the list from a list without markers unless it is named as one.
      role={as === "div" ? rest.role : "list"}
      className={cx("anwyn-stack", className)}
      data-anwyn-theme={theme}
      style={
        {
          "--anwyn-stack-top": top,
          "--anwyn-stack-step": step,
          "--anwyn-stack-gap": gap,
          "--anwyn-stack-scale": clamp(Number.isFinite(scale) ? scale : 0.94, 0.8, 1),
          "--anwyn-stack-scope": Array.from({ length: count }, (_, i) => `--${id}-${i}`).join(", ") || "none",
          ...style,
        } as CSSProperties
      }
    >
      {cards.flatMap((card, i) => {
        const key = isValidElement(card) && card.key !== null ? card.key : i;
        return [
          // Stays in the flow where the card would be if it didn't stick, so scrolling can be measured from it.
          <Item
            key={`mark-${key}`}
            aria-hidden="true"
            role="presentation"
            className="anwyn-stack-mark"
            style={
              {
                "--anwyn-stack-after": lift(count - 1) - lift(i - 1),
                viewTimelineName: `--${id}-${i}`,
              } as CSSProperties
            }
          />,
          <Item
            key={key}
            className="anwyn-stack-item"
            style={
              {
                "--anwyn-stack-i": lift(i),
                "--anwyn-stack-after": lift(count - 1) - lift(i),
              } as CSSProperties
            }
          >
            <div className="anwyn-stack-card" style={timelines(id, i, count)}>
              {card}
            </div>
          </Item>,
        ];
      })}
    </Tag>
  );
}
