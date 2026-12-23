import type { ReactElement } from "react";
import type { TimelineItem } from "./types";

interface EntryProps {
  item: TimelineItem;
  id: string;
  open: boolean;
  inked: boolean;
  current: boolean;
  more: string;
  less: string;
  onToggle: () => void;
}

export function Entry({ item, id, open, inked, current, more, less, onToggle }: EntryProps): ReactElement {
  return (
    <li
      className="anwyn-timeline-entry"
      data-inked={inked || undefined}
      data-current={current || undefined}
      data-open={open || undefined}
    >
      <span className="anwyn-timeline-mark" aria-hidden="true" />
      {item.when ? <p className="anwyn-timeline-when">{item.when}</p> : null}
      <p className="anwyn-timeline-title" id={`${id}-title`}>
        {item.title}
      </p>
      {item.place ? <p className="anwyn-timeline-place">{item.place}</p> : null}
      {item.text ? <div className="anwyn-timeline-text">{item.text}</div> : null}
      {item.media ? <div className="anwyn-timeline-media">{item.media}</div> : null}
      {item.detail ? (
        <>
          <button
            type="button"
            id={`${id}-more`}
            className="anwyn-timeline-more"
            aria-expanded={open}
            aria-controls={`${id}-detail`}
            aria-labelledby={`${id}-more ${id}-title`}
            onClick={onToggle}
          >
            {open ? less : more}
          </button>
          <div className="anwyn-timeline-fold">
            <div id={`${id}-detail`} inert={!open}>
              <div className="anwyn-timeline-detail">{item.detail}</div>
            </div>
          </div>
        </>
      ) : null}
    </li>
  );
}
