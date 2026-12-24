import { useRef, type ReactElement, type RefObject } from "react";
import { partsOf } from "../internal/find";
import { useHighlight } from "../internal/highlight";
import type { MentionFieldLabels } from "./types";
import type { Asking } from "./use-asking";

interface OptionListProps {
  id: string;
  label: string;
  asking: Asking;
  labels: MentionFieldLabels;
  panel: RefObject<HTMLDivElement | null>;
}

/** The names to choose from. In the page only while it's open. */
export function OptionList({ id, label, asking, labels, panel }: OptionListProps): ReactElement {
  const scroller = useRef<HTMLDivElement>(null);
  const { status, rows, query, active, phase, point, choose } = asking;
  const ids = rows.map(({ option }) => option.id).join("\n");
  useHighlight(scroller, active < 0 ? undefined : `${id}-${active}`, `${status}\n${ids}`);
  const words =
    status === "failed"
      ? labels.failed
      : rows.length > 0
        ? null
        : labels[asking.status === "loading" ? "loading" : "empty"];

  return (
    <div
      ref={panel}
      popover="manual"
      className="anwyn-mention-panel"
      data-anwyn-leaving={phase === "leaving" ? "" : undefined}
      onMouseDown={(event) => event.preventDefault()} // the focus stays in the text
    >
      <div ref={scroller} className="anwyn-mention-list">
        {active < 0 ? null : <div className="anwyn-mention-mark" aria-hidden="true" />}
        {words === null ? null : <p className="anwyn-mention-words">{words}</p>}
        <div role="listbox" id={`${id}-list`} aria-label={label} aria-busy={status === "loading" || undefined}>
          {status === "failed" ? (
            <div
              id={`${id}-0`}
              role="option"
              aria-selected="true"
              className="anwyn-mention-row"
              onClick={() => choose(0)}
            >
              {labels.retry}
            </div>
          ) : null}
          {rows.map(({ option, isOffered }, index) => (
            <div
              key={option.id}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              aria-disabled={isOffered ? undefined : true}
              className="anwyn-mention-row"
              // Not on enter: rows also pass under a resting mouse when the list scrolls.
              onPointerMove={() => {
                if (index !== active) point(index);
              }}
              onClick={() => choose(index)}
            >
              {option.picture === undefined ? null : (
                <span className="anwyn-mention-picture" aria-hidden="true">
                  {option.picture}
                </span>
              )}
              <span className="anwyn-mention-name">
                {partsOf(option.name, query).map((part, at) => (part.found ? <b key={at}>{part.text}</b> : part.text))}
              </span>
              {option.detail === undefined ? null : <span className="anwyn-mention-detail">{option.detail}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
