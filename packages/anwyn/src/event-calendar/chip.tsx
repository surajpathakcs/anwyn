import { memo, type CSSProperties, type ReactElement, type ReactNode } from "react";
import type { Item } from "./items";
import type { TimeWords } from "./time-words";

export interface ChipLook {
  words: TimeWords;
  /** What it's called: "event". */
  kind: string;
  helpId: string;
  movable: boolean;
  opens: boolean;
}

interface ChipProps {
  item: Item;
  look: ChipLook;
  /** A block over the hours, a bar over days, or a line in a month. */
  shape: "block" | "bar" | "line";
  /** Tells its parts apart, when midnight or the end of a week cuts it. */
  part: string;
  /** The part that's focused and read. The others are only seen. */
  leads: boolean;
  day: number;
  at: number;
  tabs: boolean;
  lifted: boolean;
  opensHere: boolean;
  closesHere: boolean;
  /** Little room: the time goes beside the title. */
  short?: boolean;
  /** One of several side by side: pointing at it says the rest. */
  slim?: boolean;
  style?: string;
}

/** Numbers for the stylesheet, passed as one string so that an unchanged chip isn't drawn again. */
export const numbers = (values: Record<string, number>): string => JSON.stringify(values);
export const vars = (values: string | undefined): CSSProperties | undefined =>
  values === undefined
    ? undefined
    : (Object.fromEntries(
        Object.entries(JSON.parse(values) as Record<string, number>).map(([name, n]) => [`--${name}`, n]),
      ) satisfies CSSProperties);

/** One event, or the part of it that's in one day or week. Presses and keys are heard by the page around it. */
export const Chip = memo(function Chip(props: ChipProps): ReactElement {
  const { item, look, shape, part, leads, day, at, tabs, lifted, opensHere, closesHere, short, slim, style } = props;
  const { event } = item;
  const movable = look.movable && !event.locked;
  const acts = movable || look.opens;
  const reads = leads
    ? {
        role: acts ? "button" : "group",
        "aria-label": look.words.name(item),
        "aria-roledescription": look.kind,
        "aria-describedby": movable ? look.helpId : undefined,
        "data-stop": `e:${item.id}`,
        "data-day": day,
        "data-at": at,
        tabIndex: tabs ? 0 : -1,
      }
    : { "aria-hidden": true };
  const { words } = look;
  const brief = shape === "line" ? words.time(item.start) : words.stay(item, item.allDay);
  return (
    <div
      {...reads}
      className="anwyn-cal-event"
      title={slim ? look.words.name(item) : undefined}
      style={vars(style)}
      data-id={item.id}
      data-part={`${item.id}@${part}`}
      data-tone={event.tone ?? "neutral"}
      data-shape={shape}
      data-anwyn-short={short ? "" : undefined}
      data-anwyn-movable={movable ? "" : undefined}
      data-anwyn-acts={acts ? "" : undefined}
      data-anwyn-lifted={lifted ? "" : undefined}
      data-anwyn-opens={opensHere ? "" : undefined}
      data-anwyn-closes={closesHere ? "" : undefined}
    >
      <span className="anwyn-cal-name" dir="auto">
        {event.title}
      </span>
      <span className="anwyn-cal-when">
        {shape === "block" ? <Times start={words.time(item.start)} end={words.time(item.end)} /> : brief}
      </span>
      {shape === "block" && event.note ? (
        <span className="anwyn-cal-note" dir="auto">
          {event.note}
        </span>
      ) : null}
      {movable && shape !== "line" ? <Edges starts={opensHere} ends={closesHere} /> : null}
    </div>
  );
});

/** Where there's no room for both, the second drops out of sight. */
const Times = ({ start, end }: { start: string; end: string }): ReactElement => (
  <>
    <span>{start}</span>
    <span>–{end}</span>
  </>
);

function Edges({ starts, ends }: { starts: boolean; ends: boolean }): ReactNode {
  return (
    <>
      {starts ? <span className="anwyn-cal-edge" data-edge="start" /> : null}
      {ends ? <span className="anwyn-cal-edge" data-edge="end" /> : null}
    </>
  );
}
