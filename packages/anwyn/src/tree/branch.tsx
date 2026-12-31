// The nested lists: each item, and under a folder the drawer its items slide out of.
import { useState, type ReactElement } from "react";
import type { LinkWith } from "../internal/linked";
import { Row } from "./row";
import type { TreeItem } from "./types";

export interface View {
  id: string;
  link: LinkWith;
  open: ReadonlySet<string>;
  selected: string | null;
  /** The folders the chosen item is in. */
  path: ReadonlySet<string>;
  /** The one tab stop. */
  stop: string | undefined;
  loading: ReadonlySet<string>;
  words: { empty: string; loading: string };
  helpId: string | undefined;
}

interface NodeProps {
  item: TreeItem;
  level: number;
  view: View;
}

function Node({ item, level, view }: NodeProps): ReactElement {
  const folder = item.items !== undefined;
  const open = folder && view.open.has(item.id);
  const busy = view.loading.has(item.id);
  // What was never opened isn't drawn; what was stays, to close smoothly.
  const [seen, setSeen] = useState(open);
  if (open && !seen) setSeen(true);
  const row = `${view.id}-row-${item.id}`;
  const described = [item.note !== undefined && `${row}-note`, view.helpId].filter(Boolean).join(" ");

  return (
    <li
      role="treeitem"
      data-id={item.id}
      tabIndex={view.stop === item.id ? 0 : -1}
      aria-label={item.name}
      aria-describedby={described === "" ? undefined : described}
      aria-level={level}
      aria-expanded={folder ? open : undefined}
      aria-selected={view.selected === item.id}
      aria-disabled={item.disabled === true ? true : undefined}
      aria-busy={busy || undefined}
    >
      <Row item={item} id={row} link={view.link} loading={busy ? view.words.loading : undefined} />
      {folder ? (
        <div className="anwyn-tree-fold" data-anwyn-open={open || undefined} inert={!open}>
          <ul role="group" data-anwyn-current={view.path.has(item.id) || undefined}>
            {seen ? <Nodes items={item.items ?? []} level={level + 1} view={view} /> : null}
            {seen && !busy && item.items?.length === 0 ? (
              <li role="none" className="anwyn-tree-empty">
                {view.words.empty}
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

export function Nodes({ items, level, view }: { items: readonly TreeItem[]; level: number; view: View }): ReactElement {
  return (
    <>
      {items.map((item) => (
        <Node key={item.id} item={item} level={level} view={view} />
      ))}
    </>
  );
}
