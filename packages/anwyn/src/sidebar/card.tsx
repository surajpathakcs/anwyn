// The card beside a row, in the top layer: a folder's items, or else the full name.
import { useRef, type KeyboardEvent, type ReactElement } from "react";
import type { LinkWith } from "../internal/linked";
import { useIsoLayoutEffect } from "../internal/ref";
import { Row } from "./row";
import { isFolder } from "./tree";
import type { SidebarItem } from "./types";
import type { Card as Held, Shown } from "./use-card";

const GAP = 10;
const PAD = 8;

interface CardProps {
  item: SidebarItem;
  shown: Shown;
  card: Held;
  /** Whether a folder's items go in it. */
  collapsed: boolean;
  link: LinkWith;
  id: string;
  onChoose: (item: SidebarItem) => void;
}

export function Card({ item, shown, card, collapsed, link, id, onChoose }: CardProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const folder = collapsed && isFolder(item);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if ("showPopover" in el) el.showPopover();
    const at = shown.row.getBoundingClientRect();
    const rtl = getComputedStyle(shown.row).direction === "rtl";
    const beside = rtl ? at.left - GAP - el.offsetWidth : at.right + GAP;
    el.style.left = `${Math.max(PAD, Math.min(beside, window.innerWidth - el.offsetWidth - PAD))}px`;
    el.style.top = `${Math.max(PAD, Math.min(at.top, window.innerHeight - el.offsetHeight - PAD))}px`;
    if (shown.focus) el.querySelector<HTMLElement>(".anwyn-sidebar-row")?.focus({ preventScroll: true });
  }, [shown]);

  // Tab past either end goes back to the folder, and on from there.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== "Tab") return;
    const rows = event.currentTarget.querySelectorAll(".anwyn-sidebar-row");
    if (event.target !== rows[event.shiftKey ? 0 : rows.length - 1]) return;
    if (event.shiftKey) event.preventDefault();
    shown.row.focus({ preventScroll: true });
    card.close();
  };

  return (
    <div
      ref={ref}
      id={`${id}-card`}
      popover="manual"
      className="anwyn-sidebar-card"
      // The name alone is already the row's own.
      aria-hidden={folder ? undefined : true}
      role={folder ? "group" : undefined}
      aria-label={folder ? item.label : undefined}
      onKeyDown={onKeyDown}
      onPointerEnter={card.stay}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") card.leave();
      }}
    >
      <p>
        {item.label}
        {!folder && item.badge !== undefined ? <span className="anwyn-sidebar-badge">{item.badge}</span> : null}
      </p>
      {folder ? (
        <ul role="list">
          {item.items?.map((one) => (
            <li key={one.id}>
              <Row item={one} link={link} sub onPress={() => onChoose(one)} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
