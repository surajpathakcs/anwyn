import { useRef, type KeyboardEvent, type ReactElement } from "react";
import { moveTo } from "../internal/tab-keys";
import { useMark } from "../internal/tab-mark";
import { isRtl } from "./find";
import type { Page } from "./use-page";
import type { EventCalendarView } from "./types";

interface ToolbarProps {
  page: Page;
  title: string;
  id: string;
  onToday: () => void;
  onView: (view: EventCalendarView) => void;
}

/** What's shown, the way back and on, and the views. */
export function Toolbar({ page, title, id, onToday, onView }: ToolbarProps): ReactElement {
  const { say, views, view, go, today, rows, unsure } = page;
  const known = rows !== null;
  const here = today !== null && known && rows.flat().includes(today);
  return (
    <div className="anwyn-cal-bar">
      <p className="anwyn-cal-title" aria-live="polite">
        {title}
      </p>
      <div className="anwyn-cal-go">
        <button
          type="button"
          className="anwyn-cal-step"
          aria-label={say.earlier}
          disabled={!known}
          onClick={() => go(-1)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 3.5 5.5 8l4.5 4.5" />
          </svg>
        </button>
        <button
          type="button"
          className="anwyn-cal-today"
          data-anwyn-here={here ? "" : undefined}
          disabled={!known}
          onClick={onToday}
        >
          {say.today}
        </button>
        <button type="button" className="anwyn-cal-step" aria-label={say.later} disabled={!known} onClick={() => go(1)}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m6 3.5 4.5 4.5L6 12.5" />
          </svg>
        </button>
      </div>
      {views.length > 1 ? <Views views={views} view={view} say={say} id={id} unsure={unsure} onView={onView} /> : null}
    </div>
  );
}

type ViewsProps = Pick<Page, "views" | "view" | "say" | "unsure"> & Pick<ToolbarProps, "id" | "onView">;

function Views({ views, view, say, id, unsure, onView }: ViewsProps): ReactElement {
  const list = useRef<HTMLDivElement>(null);
  const chosen = Math.max(0, views.indexOf(view));
  useMark(list, chosen, views.length, "--anwyn-cal");
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const to = moveTo(event.key, chosen, views.length, isRtl(event.currentTarget));
    if (to === null) return;
    event.preventDefault();
    onView(views[to]);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[to].focus({ preventScroll: true });
  };
  return (
    <div
      ref={list}
      role="tablist"
      aria-label={say.views}
      className="anwyn-cal-views"
      data-anwyn-unsure={unsure ? "" : undefined}
      onKeyDown={onKeyDown}
    >
      {views.map((one, i) => (
        <button
          key={one}
          type="button"
          role="tab"
          id={`${id}-${one}`}
          aria-selected={i === chosen}
          aria-controls={`${id}-page`}
          tabIndex={i === chosen ? 0 : -1}
          onClick={() => onView(one)}
        >
          {say[one]}
        </button>
      ))}
    </div>
  );
}
