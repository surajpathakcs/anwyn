// What one row shows. Memoised: it only hears what it draws.
import { memo, type ElementType, type ReactElement } from "react";
import { Linked, type LinkWith } from "../internal/linked";
import { FolderIcon, SheetIcon } from "./icons";
import { cut, kindOf } from "./kinds";
import type { TreeItem } from "./types";

interface RowProps {
  item: TreeItem;
  id: string;
  link: LinkWith;
  /** Given while its items are on their way. */
  loading: string | undefined;
}

export const Row = memo(function Row({ item, id, link: made, loading }: RowProps): ReactElement {
  const [start, end] = cut(item.name);
  const link = item.href !== undefined && !item.items && !item.disabled;
  const Tag: ElementType = link ? Linked : "span";
  return (
    <div className="anwyn-tree-row" id={id}>
      <Tag
        className="anwyn-tree-press"
        {...(link ? { with: made, href: item.href, tabIndex: -1, draggable: false } : {})}
      >
        <span className="anwyn-tree-icon" aria-hidden="true">
          {item.icon ?? (item.items ? <FolderIcon /> : <SheetIcon kind={kindOf(item.name)} />)}
        </span>
        <span className="anwyn-tree-name" title={end ? item.name : undefined}>
          <span className="anwyn-tree-start">{start}</span>
          {end ? <span className="anwyn-tree-end">{end}</span> : null}
        </span>
      </Tag>
      {loading !== undefined ? <span className="anwyn-tree-ring" role="img" aria-label={loading} /> : null}
      {item.note !== undefined ? (
        <span className="anwyn-tree-note" id={`${id}-note`}>
          {item.note}
        </span>
      ) : null}
    </div>
  );
});
