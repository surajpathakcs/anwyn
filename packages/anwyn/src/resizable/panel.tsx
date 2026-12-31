import { createContext, use, useRef, type ComponentPropsWithRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { css } from "./dom";
import type { ResizablePanelProps } from "./types";
import { useScrolls } from "./use-scrolls";

/** What a pane is told by the Resizable it's in. */
export const PaneContext = createContext<{ id: string; size: number } | null>(null);

/** For the Resizable, which reads them off this element, and not for the page. */
const OURS: ReadonlySet<string> = new Set(["defaultSize", "collapsible", "collapsed", "onCollapsedChange", "snap"]);
const forDiv = (props: Omit<ResizablePanelProps, "label">): ComponentPropsWithRef<"div"> =>
  Object.fromEntries(Object.entries(props).filter(([name]) => !OURS.has(name)));

/** One pane of a Resizable. */
export function ResizablePanel({
  label,
  min = 10,
  max = 100,
  className,
  style,
  children,
  ref,
  ...rest
}: ResizablePanelProps): ReactElement {
  const pane = use(PaneContext);
  const folded = pane?.size === 0;
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const scrolls = useScrolls(root);
  return (
    <div
      id={pane?.id}
      role="group"
      aria-label={label}
      tabIndex={scrolls ? 0 : undefined}
      {...forDiv(rest)}
      ref={merged}
      className={cx("anwyn-resize-pane", className)}
      style={
        {
          ...style,
          "--anwyn-resize-min": css(min),
          "--anwyn-resize-max": css(max),
          flexGrow: pane?.size,
        } as CSSProperties
      }
      data-anwyn-folded={folded ? "" : undefined}
      inert={folded}
    >
      <PaneContext value={null}>
        <div className="anwyn-resize-inside">{children}</div>
      </PaneContext>
    </div>
  );
}
