import type { ReactElement, ReactNode, Ref } from "react";
import { pieces, type Group } from "./search";
import type { Command } from "./types";

interface ResultsProps {
  ref: Ref<HTMLDivElement>;
  id: string;
  label: string;
  groups: readonly Group[];
  active: Command | undefined;
  rowId: (command: Command) => string;
  empty: ReactNode;
  onPoint: (command: Command) => void;
  onSelect: (command: Command) => void;
}

/** The commands found, under their headings, with one highlight that glides between them. */
export function Results(props: ResultsProps): ReactElement {
  const { ref, id, label, groups, active, rowId, empty, onPoint, onSelect } = props;
  return (
    <div ref={ref} className="anwyn-command-list">
      {active ? <div className="anwyn-command-mark" aria-hidden="true" /> : null}
      <div role="listbox" id={`${id}-list`} aria-label={label}>
        {groups.map(({ name, found }, i) => (
          <div key={name ?? ""} role="group" aria-labelledby={name === undefined ? undefined : `${id}-group-${i}`}>
            {name === undefined ? null : (
              <p id={`${id}-group-${i}`} className="anwyn-command-group">
                {name}
              </p>
            )}
            {found.map(({ command, marks }) => (
              <div
                key={command.id}
                id={rowId(command)}
                role="option"
                aria-selected={command === active}
                className="anwyn-command-row"
                // Not on enter: rows also pass under a resting mouse when the list scrolls.
                onPointerMove={() => {
                  if (command !== active) onPoint(command);
                }}
                onPointerDown={(event) => event.preventDefault()} // the focus stays in the field
                onClick={() => onSelect(command)}
              >
                {command.icon !== undefined ? <span className="anwyn-command-icon">{command.icon}</span> : null}
                <span className="anwyn-command-label">
                  {pieces(command.label, marks).map(({ text, matched }, n) =>
                    matched ? <mark key={n}>{text}</mark> : text,
                  )}
                </span>
                {command.hint !== undefined ? <span className="anwyn-command-hint">{command.hint}</span> : null}
              </div>
            ))}
          </div>
        ))}
      </div>
      {active ? null : <p className="anwyn-command-empty">{empty}</p>}
    </div>
  );
}
