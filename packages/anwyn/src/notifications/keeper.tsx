// The scroller. It measures where the row being read is before React changes the page and puts it back after, by
// scrolling; where there isn't enough to scroll, by leaving room above or below.
import { Component, createRef, type ReactNode, type RefObject } from "react";

export interface KeeperProps {
  children: ReactNode;
  /** Whether a pointer or the focus is on the list. */
  attended: () => boolean;
  /** The ids of the rows the reader is on, the most telling first. */
  on: () => readonly (string | null)[];
  /** True once, when the change being made is meant to move things. */
  loose: () => boolean;
  scroller: RefObject<HTMLDivElement | null>;
  onScrolled: (scrolled: boolean) => void;
}

type Spot = { id: string; top: number } | null;

export class Keeper extends Component<KeeperProps> {
  private lead = createRef<HTMLDivElement>();
  private tail = createRef<HTMLDivElement>();
  private room = { lead: 0, tail: 0 };

  private row(id: string): HTMLElement | undefined {
    const rows = this.props.scroller.current?.querySelectorAll<HTMLElement>("[data-id]") ?? [];
    return [...rows].find((row) => row.dataset.id === id);
  }

  override getSnapshotBeforeUpdate(): Spot {
    const el = this.props.scroller.current;
    if (!el || this.props.loose()) return null;
    const attended = this.props.attended();
    if (!attended && el.scrollTop <= 1 && this.room.lead === 0) return null;
    const top = el.getBoundingClientRect().top;
    const spot = (row: HTMLElement): Spot => ({ id: row.dataset.id ?? "", top: row.getBoundingClientRect().top - top });
    for (const id of this.props.on()) {
      const row = id === null ? undefined : this.row(id);
      if (row) return spot(row);
    }
    for (const row of el.querySelectorAll<HTMLElement>("[data-id]")) {
      const rect = row.getBoundingClientRect();
      if (rect.height > 0 && rect.top >= top - 1) return spot(row);
    }
    return null;
  }

  override componentDidUpdate(_: KeeperProps, __: unknown, spot: Spot): void {
    const el = this.props.scroller.current;
    if (!el || !spot) return;
    const row = this.row(spot.id);
    // The one being read has gone itself: what's below may close up.
    if (!row) return;
    const moved = row.getBoundingClientRect().top - el.getBoundingClientRect().top - spot.top;
    if (Math.abs(moved) < 0.5) return;
    const wanted = el.scrollTop + moved;
    if (wanted < 0) {
      this.set("lead", this.room.lead - wanted);
      el.scrollTop = 0;
      return;
    }
    el.scrollTop = wanted;
    // Twice, because a list that may still grow takes some of the room for itself.
    for (let i = 0; i < 3 && wanted - el.scrollTop > 0.5; i++) {
      this.set("tail", this.room.tail + wanted - el.scrollTop);
      el.scrollTop = wanted;
    }
  }

  private set(which: "lead" | "tail", size: number): void {
    this.room[which] = Math.max(0, size);
    const el = this[which].current;
    if (el) el.style.height = this.room[which] ? `${this.room[which]}px` : "";
  }

  /** Gives the room back: when nobody is reading, or the list is to start afresh. */
  settle(): void {
    const el = this.props.scroller.current;
    if (!el) return;
    this.set("lead", 0);
    if (el.scrollTop <= 1) this.set("tail", 0);
  }

  private scrolled = (): void => {
    const el = this.props.scroller.current;
    if (!el) return;
    // Room that has been scrolled past can go without anything being seen to move.
    const above = Math.min(this.room.lead, el.scrollTop);
    if (above > 0) {
      this.set("lead", this.room.lead - above);
      el.scrollTop -= above;
    }
    const below = el.scrollHeight - el.clientHeight - el.scrollTop;
    if (this.room.tail > 0 && below > 0.5) this.set("tail", this.room.tail - below);
    this.props.onScrolled(el.scrollTop > 1);
  };

  override render(): ReactNode {
    return (
      <div ref={this.props.scroller} className="anwyn-notifications-scroll" onScroll={this.scrolled}>
        <div ref={this.lead} className="anwyn-notifications-room" />
        {this.props.children}
        <div ref={this.tail} className="anwyn-notifications-room" />
      </div>
    );
  }
}
