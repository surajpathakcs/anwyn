// One row: a link or a button, with its icon's place and its words.
import type { ElementType, MouseEvent, ReactElement } from "react";
import { Linked, type LinkWith } from "../internal/linked";
import { initial } from "./tree";
import type { SidebarItem } from "./types";

interface RowProps {
  item: SidebarItem;
  link: LinkWith;
  /** Inside a folder or the card: no place for an icon of its own. */
  sub?: boolean;
  /** Given to a folder. */
  folder?: { expanded: boolean; controls: string | undefined; holds: string | undefined };
  onPress: (event: MouseEvent<HTMLElement>) => void;
}

export function Row({ item, link: made, sub, folder, onPress }: RowProps): ReactElement {
  const link = folder === undefined && item.href !== undefined;
  const Tag: ElementType = link ? Linked : "button";
  return (
    <Tag
      className="anwyn-sidebar-row"
      {...(link ? { with: made, href: item.href, draggable: false } : { type: "button" })}
      data-anwyn-item={item.id}
      data-anwyn-sub={sub ? "" : undefined}
      data-anwyn-holds={folder?.holds !== undefined ? "" : undefined}
      aria-current={!folder && item.current ? "page" : undefined}
      aria-expanded={folder?.expanded}
      aria-controls={folder?.controls}
      onClick={onPress}
    >
      {sub ? null : (
        <span className="anwyn-sidebar-icon" aria-hidden="true">
          {item.icon ?? <span className="anwyn-sidebar-letter">{initial(item.label)}</span>}
        </span>
      )}
      <span className="anwyn-sidebar-words">
        {sub && item.icon !== undefined ? (
          <span className="anwyn-sidebar-subicon" aria-hidden="true">
            {item.icon}
          </span>
        ) : null}
        <span className="anwyn-sidebar-name">{item.label}</span>
        {item.badge !== undefined ? (
          <>
            {" "}
            <span className="anwyn-sidebar-badge">{item.badge}</span>
          </>
        ) : null}
        {folder ? (
          <svg className="anwyn-sidebar-chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="m6 4 4 4-4 4" />
          </svg>
        ) : null}
      </span>
      {folder?.holds !== undefined ? <span className="anwyn-sidebar-holds">, {folder.holds}</span> : null}
    </Tag>
  );
}
