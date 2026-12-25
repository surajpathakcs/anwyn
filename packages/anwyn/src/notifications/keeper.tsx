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
  /** Where each row was last seen, from the top of the scroller. */
  private tops = new Map<string, number>();
  private grown: ResizeObserver | undefined;

  override componentDidMount(): void {
    const el = this.props.scroller.current;
    const feed = el?.querySelector('[role="feed"]');
    if (!el || !feed) return;
    // A row may grow by itself, without the list being drawn again.
    this.grown = new ResizeObserver(() => {
      this.hold(this.spot((row) => this.tops.get(row.dataset.id ?? "") ?? NaN));
      this.look();
    });
    this.grown.observe(feed);
    this.look();
  }

  override componentWillUnmount(): void {
    this.grown?.disconnect();
  }

  private top(row: HTMLElement): number {
    return row.getBoundingClientRect().top - (this.props.scroller.current?.getBoundingClientRect().top ?? 0);
  }

  private look(): void {
    const rows = this.props.scroller.current?.querySelectorAll<HTMLElement>("[data-id]") ?? [];
    this.tops = new Map([...rows].map((row) => [row.dataset.id ?? "", this.top(row)]));
  }

  private row(id: string): HTMLElement | undefined {
    const rows = this.props.scroller.current?.querySelectorAll<HTMLElement>("[data-id]") ?? [];
    return [...rows].find((row) => row.dataset.id === id);
  }

  override getSnapshotBeforeUpdate(): Spot {
    return this.props.loose() ? null : this.spot((row) => this.top(row));
  }

  override componentDidUpdate(_: KeeperProps, __: unknown, spot: Spot): void {
    this.hold(spot);
    this.look();
  }

  /** The row being read, and where it was. */
  private spot(topOf: (row: HTMLElement) => number): Spot {
    const el = this.props.scroller.current;
    if (!el) return null;
    const attended = this.props.attended();
    if (!attended && el.scrollTop <= 1 && this.room.lead === 0) return null;
    for (const id of this.props.on()) {
      const row = id === null ? undefined : this.row(id);
      if (row) return { id: row.dataset.id ?? "", top: topOf(row) };
    }
    for (const row of el.querySelectorAll<HTMLElement>("[data-id]")) {
      const top = topOf(row);
      if (top >= -1) return { id: row.dataset.id ?? "", top };
    }
    return null;
  }

  private hold(spot: Spot): void {
    const el = this.props.scroller.current;
    if (!el || !spot) return;
    const row = this.row(spot.id);
    // The one being read has gone itself: what's below may close up.
    if (!row) return;
    const moved = this.top(row) - spot.top;
    if (!(Math.abs(moved) >= 0.5)) return;
    const wanted = el.scrollTop + moved;
    if (wanted < 0) {
      this.set("lead", this.room.lead - wanted);
      el.scrollTop = 0;
      return;
    }
    this.scroll(wanted);
    // Twice, because a list that may still grow takes some of the room for itself.
    for (let i = 0; i < 3 && wanted - el.scrollTop > 0.5; i++) {
      this.set("tail", this.room.tail + wanted - el.scrollTop);
      this.scroll(wanted);
    }
  }

  /** Safari scrolls by whole pixels, and cuts off the rest instead of rounding it. */
  private scroll(to: number): void {
    const el = this.props.scroller.current;
    if (!el) return;
    el.scrollTop = to;
    if (Math.abs(el.scrollTop - to) > 0.5) el.scrollTop = Math.round(to);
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
    this.look();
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
    this.look();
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
