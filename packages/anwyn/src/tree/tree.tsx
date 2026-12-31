import { useRef, type PointerEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Nodes, type View } from "./branch";
import { LABELS } from "./labels";
import type { TreeProps } from "./types";
import { useMarks } from "./use-marks";
import { useTree } from "./use-tree";

/** Files and folders. A folder opens like a drawer, and what's inside slides out from under it. */
export function Tree(props: TreeProps): ReactElement {
  const {
    items,
    label,
    open,
    defaultOpen,
    onOpenChange,
    selected,
    defaultSelected,
    onSelect,
    onMove,
    onLoad,
    as = "a",
    render,
    labels,
    theme = "auto",
    className,
    ref,
    onPointerOver,
    onPointerLeave,
    ...rest
  } = props;
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const id = useDomId("anwyn-tree");
  const say = { ...LABELS, ...labels };
  const tree = useTree(
    { items, open, defaultOpen, onOpenChange, selected, defaultSelected, onSelect, onMove, onLoad },
    say,
    root,
  );
  const hover = useMarks(root, tree.chosenShows ? `${id}-row-${tree.chosen ?? ""}` : undefined, tree.shape);
  const view: View = {
    id,
    link: render ?? as,
    open: tree.open,
    selected: tree.chosen,
    path: tree.path,
    stop: tree.stop,
    loading: tree.loading,
    words: say,
    helpId: onMove ? `${id}-help` : undefined,
  };

  const over = (event: PointerEvent<HTMLDivElement>): void => {
    onPointerOver?.(event);
    if (event.defaultPrevented || event.pointerType === "touch") return;
    hover((event.target as Element).closest<HTMLElement>(".anwyn-tree-row"));
  };

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-tree", className)}
      data-anwyn-theme={theme}
      onPointerOver={over}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        hover(null);
      }}
    >
      <div className="anwyn-tree-in">
        <div className="anwyn-tree-bed anwyn-tree-hover" aria-hidden="true" />
        <div
          className="anwyn-tree-bed anwyn-tree-chosen"
          data-anwyn-on={tree.chosenShows || undefined}
          aria-hidden="true"
        />
        <ul role="tree" aria-label={label} {...tree.handlers}>
          <Nodes items={items} level={1} view={view} />
        </ul>
        <div className="anwyn-tree-line" aria-hidden="true" />
        {onMove ? (
          <>
            <span id={`${id}-help`} hidden>
              {say.help}
            </span>
            <span role="status" style={srOnly}>
              {tree.heard}
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}
