// The groups, their rows, and the folders that open in place.
import type { MouseEvent, ReactElement } from "react";
import type { LinkWith } from "../internal/linked";
import { Row } from "./row";
import { holdsCurrent, isFolder } from "./tree";
import type { SidebarGroup, SidebarItem } from "./types";
import type { Card } from "./use-card";
import type { Folders } from "./use-folders";

interface ListProps {
  groups: readonly SidebarGroup[];
  link: LinkWith;
  id: string;
  collapsed: boolean;
  folders: Folders;
  card: Card;
  holds: string;
  onChoose: (item: SidebarItem) => void;
}

export function List(props: ListProps): ReactElement {
  const { groups, link, id, collapsed, folders, card, holds, onChoose } = props;

  const entry = (item: SidebarItem, key: string): ReactElement => {
    if (!isFolder(item)) {
      return (
        <li key={item.id}>
          <Row item={item} link={link} onPress={() => onChoose(item)} />
        </li>
      );
    }
    const open = folders.open.has(item.id);
    const carded = card.shown?.id === item.id;
    const inside = `${id}-${key}`;
    const press = (event: MouseEvent<HTMLElement>): void => {
      if (collapsed) card.press(item.id, event.currentTarget, event.detail === 0);
      else folders.toggle(item.id);
    };
    return (
      <li key={item.id}>
        <Row
          item={item}
          link={link}
          onPress={press}
          folder={{
            expanded: collapsed ? carded : open,
            controls: collapsed ? (carded ? `${id}-card` : undefined) : inside,
            holds: collapsed && holdsCurrent(item) ? holds : undefined,
          }}
        />
        <div
          className="anwyn-sidebar-fold"
          id={inside}
          data-anwyn-open={open ? "" : undefined}
          inert={!open || collapsed}
        >
          <ul role="list">
            {item.items?.map((one) => (
              <li key={one.id}>
                <Row item={one} link={link} sub onPress={() => onChoose(one)} />
              </li>
            ))}
          </ul>
        </div>
      </li>
    );
  };

  return (
    <>
      {groups.map((group, g) => (
        <div key={g} className="anwyn-sidebar-group">
          {group.title !== undefined ? (
            <p className="anwyn-sidebar-title" id={`${id}-title-${g}`}>
              {group.title}
            </p>
          ) : null}
          <ul role="list" aria-labelledby={group.title !== undefined ? `${id}-title-${g}` : undefined}>
            {group.items.map((item, i) => entry(item, `${g}-${i}`))}
          </ul>
        </div>
      ))}
    </>
  );
}
