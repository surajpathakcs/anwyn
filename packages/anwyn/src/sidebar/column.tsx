// What the column holds, wide or in the drawer: the brand, the scrolling list, the foot.
import { useRef, type FocusEvent, type ReactElement, type ReactNode } from "react";
import type { LinkWith } from "../internal/linked";
import { useDomId } from "../internal/dom-id";
import { Card } from "./card";
import { List } from "./list";
import { findTop } from "./tree";
import type { SidebarGroup, SidebarItem } from "./types";
import { useCard } from "./use-card";
import type { Folders } from "./use-folders";
import { useMark } from "./use-mark";
import { useScrollEdges } from "./use-scroll-edges";

export interface ColumnProps {
  groups: readonly SidebarGroup[];
  label: string;
  brand: ReactNode;
  brandSmall: ReactNode;
  end: ReactNode;
  link: LinkWith;
  holds: string;
  folders: Folders;
  collapsed: boolean;
  /** A script for the server's HTML, to fold it before the first paint. */
  early?: string;
  /** A link or button was chosen. */
  onPick?: () => void;
}

const topRow = (target: EventTarget): HTMLElement | null =>
  (target as Element).closest<HTMLElement>(".anwyn-sidebar-nav .anwyn-sidebar-row");

/** Worth a card: folded, or with a name cut short. */
function wants(row: HTMLElement, folded: boolean): boolean {
  if (folded) return !row.hasAttribute("data-anwyn-sub");
  const name = row.querySelector<HTMLElement>(".anwyn-sidebar-name");
  return !row.hasAttribute("data-anwyn-sub") && name !== null && name.scrollWidth > name.clientWidth;
}

export function Column(props: ColumnProps): ReactElement {
  const { groups, label, brand, brandSmall, end, link, holds, folders, collapsed, early, onPick } = props;
  const id = useDomId("anwyn-sidebar");
  const nav = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const card = useCard();
  const current = groups
    .flatMap((group) => group.items.flatMap((item) => [item, ...(item.items ?? [])]))
    .find((item) => item.current)?.id;
  const point = useMark(nav, collapsed, folders.open, current ?? "");
  useScrollEdges(scroller);
  const about = card.shown ? findTop(groups, card.shown.id) : undefined;

  const choose = (item: SidebarItem): void => {
    card.close();
    item.onSelect?.();
    onPick?.();
  };
  const come = (row: HTMLElement | null, now: boolean): void => {
    const itemId = row?.dataset.anwynItem;
    if (row && itemId !== undefined && wants(row, collapsed)) card.rest(itemId, row, now);
    else card.leave();
  };

  return (
    <div
      className="anwyn-sidebar-column"
      data-anwyn-folded={collapsed ? "" : undefined}
      // The early script may have folded it already.
      suppressHydrationWarning
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) card.close();
      }}
    >
      {early !== undefined ? <script dangerouslySetInnerHTML={{ __html: early }} /> : null}
      {brand !== undefined || brandSmall !== undefined ? (
        <div className="anwyn-sidebar-brand">
          <div className="anwyn-sidebar-brand-full">{brand}</div>
          {brandSmall !== undefined ? <div className="anwyn-sidebar-brand-small">{brandSmall}</div> : null}
        </div>
      ) : null}
      <div ref={scroller} className="anwyn-sidebar-scroll" onScroll={card.scrolled}>
        <nav
          ref={nav}
          className="anwyn-sidebar-nav"
          aria-label={label}
          onPointerOver={(event) => {
            if (event.pointerType !== "mouse") return;
            const row = topRow(event.target);
            point(row);
            if (row) come(row, false);
          }}
          onPointerLeave={(event) => {
            point(null);
            if (event.pointerType === "mouse") card.leave();
          }}
          onFocus={(event) => {
            const row = topRow(event.target);
            if (row?.matches(":focus-visible")) come(row, true);
          }}
        >
          <span className="anwyn-sidebar-bed" data-anwyn-bed="pointed" aria-hidden="true" />
          <span className="anwyn-sidebar-bed" data-anwyn-bed="current" aria-hidden="true" />
          <List
            groups={groups}
            link={link}
            id={id}
            collapsed={collapsed}
            folders={folders}
            card={card}
            holds={holds}
            onChoose={choose}
          />
        </nav>
      </div>
      {end !== undefined ? <div className="anwyn-sidebar-end">{end}</div> : null}
      {card.shown && about ? (
        <Card item={about} shown={card.shown} card={card} collapsed={collapsed} link={link} id={id} onChoose={choose} />
      ) : null}
    </div>
  );
}
