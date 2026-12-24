import { useRef, type ReactElement, type RefObject } from "react";
import { partsOf } from "../internal/find";
import { useHighlight } from "../internal/highlight";
import type { Suggestions } from "./use-suggestions";

interface SuggestionListProps {
  id: string;
  label: string;
  list: Suggestions;
  panel: RefObject<HTMLDivElement | null>;
  onPick: (tag: string) => void;
}

/** The tags to choose from. In the page only while it's open. */
export function SuggestionList({ id, label, list, panel, onPick }: SuggestionListProps): ReactElement {
  const scroller = useRef<HTMLDivElement>(null);
  const { rows, active, phase, text } = list;
  useHighlight(scroller, active < 0 ? undefined : `${id}-${active}`, rows.join("\n"));

  return (
    <div
      ref={panel}
      popover="manual"
      className="anwyn-tag-panel"
      data-anwyn-leaving={phase === "leaving" ? "" : undefined}
      onMouseDown={(event) => event.preventDefault()} // the focus stays in the line
    >
      <div ref={scroller} className="anwyn-tag-list">
        {active < 0 ? null : <div className="anwyn-tag-mark" aria-hidden="true" />}
        <div role="listbox" id={`${id}-list`} aria-label={label}>
          {rows.map((tag, index) => (
            <div
              key={tag}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              className="anwyn-tag-row"
              // Not on enter: rows also pass under a resting mouse when the list scrolls.
              onPointerMove={() => {
                if (index !== active) list.point(index);
              }}
              onClick={() => onPick(tag)}
            >
              <span>
                {partsOf(tag, text).map((part, at) => (part.found ? <b key={at}>{part.text}</b> : part.text))}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
