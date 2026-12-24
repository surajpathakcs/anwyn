import { Children, Fragment, isValidElement, useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { EDGE, say } from "./dom";
import { LABELS } from "./labels";
import { PaneContext } from "./panel";
import type { ResizablePanelProps, ResizableProps } from "./types";
import { useEdges } from "./use-edges";
import { guess, starting, usePanes } from "./use-panes";

/**
 * Panes with an edge between them that can be pulled. The edge has weight: it holds a little at the sizes that matter,
 * and folding a pane away takes a clear pull past its smallest.
 */
export function Resizable({
  children,
  direction = "row",
  remember,
  onLayout,
  labels,
  theme = "auto",
  className,
  ref,
  ...rest
}: ResizableProps): ReactElement {
  const id = useDomId("anwyn-resize");
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const row = direction === "row";
  const said = { ...LABELS, ...labels };
  const panels = Children.toArray(children).filter((child) => isValidElement<ResizablePanelProps>(child));
  const props = panels.map((panel) => panel.props);
  const keys = panels.map((panel) => String(panel.key));

  const panes = usePanes(root, row, keys, props, said, remember, onLayout);
  const { open } = starting(props);
  const snaps = props.map(({ snap = [] }, i) => [...snap, open[i]]);
  const edges = useEdges(root, row, panes, open, snaps);
  const { sizes } = panes;
  const idOf = (i: number): string => props[i].id ?? `${id}-${keys[i].replace(/[^a-zA-Z0-9_-]/g, "")}-${i}`;
  const limits = guess(props);

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-resize", className)}
      data-anwyn-theme={theme}
      data-anwyn-direction={direction}
    >
      {panels.map((panel, i) => {
        if (i === panels.length - 1)
          return (
            <PaneContext key={keys[i]} value={{ id: idOf(i), size: sizes[i] }}>
              {panel}
            </PaneContext>
          );
        const { now, min, max, text } = say(sizes, limits, i, props, said);
        return (
          <Fragment key={keys[i]}>
            <PaneContext value={{ id: idOf(i), size: sizes[i] }}>{panel}</PaneContext>
            <div
              role="separator"
              tabIndex={0}
              className={EDGE}
              aria-label={said.edge(props[i].label, props[i + 1].label)}
              aria-orientation={row ? "vertical" : "horizontal"}
              aria-controls={idOf(i)}
              aria-valuenow={now}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuetext={text}
              onPointerDown={(event) => edges.onPointerDown(event, i)}
              onPointerMove={edges.onPointerMove}
              onPointerLeave={edges.onPointerLeave}
              onKeyDown={(event) => edges.onKeyDown(event, i)}
              onDoubleClick={() => edges.onDoubleClick(i)}
            >
              <span className="anwyn-resize-grip" aria-hidden="true" />
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
