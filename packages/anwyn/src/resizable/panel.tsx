import { createContext, use, type ComponentPropsWithRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { css } from "./dom";
import type { ResizablePanelProps } from "./types";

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
  ...rest
}: ResizablePanelProps): ReactElement {
  const pane = use(PaneContext);
  const folded = pane?.size === 0;
  return (
    <div
      id={pane?.id}
      role="group"
      aria-label={label}
      {...forDiv(rest)}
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
