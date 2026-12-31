import { useId, useRef, useState, type ReactElement } from "react";
import type { SheetColumn, SheetImportLabels } from "./types";
import type { Sheet } from "./use-sheet";

interface MatchStepProps {
  sheet: Sheet;
  columns: readonly SheetColumn[];
  labels: SheetImportLabels;
}

/** Your columns, each with the one of the file that fills it. */
export function MatchStep({ sheet, columns, labels }: MatchStepProps): ReactElement {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [asked, setAsked] = useState(false);
  const { theirs, matches } = sheet;
  const unused = theirs.filter((_, i) => !matches.includes(i)).map(({ name }) => name);
  const missing = columns.findIndex((column, i) => column.required && matches[i] === null);

  return (
    <>
      <ul role="list" ref={list} className="anwyn-sheet-import-matches">
        {columns.map((column, i) => {
          const from = matches[i];
          const lacks = asked && column.required && from === null;
          return (
            <li key={column.id}>
              <label htmlFor={`${id}-${column.id}`}>
                {column.name}
                {column.required ? (
                  <span className="anwyn-sheet-import-needed" data-anwyn-wrong={lacks ? "" : undefined}>
                    {" "}
                    {labels.needed}
                  </span>
                ) : null}
              </label>
              <span className="anwyn-sheet-import-select">
                <select
                  id={`${id}-${column.id}`}
                  value={from ?? ""}
                  aria-invalid={lacks ? true : undefined}
                  aria-describedby={`${id}-${column.id}-some`}
                  onChange={(event) => sheet.match(i, event.target.value === "" ? null : Number(event.target.value))}
                >
                  <option value="">{labels.leave}</option>
                  <optgroup label={labels.inFile}>
                    {theirs.map(({ name }, at) => (
                      <option key={at} value={at}>
                        {name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </span>
              <span id={`${id}-${column.id}-some`} className="anwyn-sheet-import-some">
                {from === null ? null : theirs[from].some.join(", ")}
              </span>
            </li>
          );
        })}
      </ul>
      <label className="anwyn-sheet-import-check">
        <input type="checkbox" checked={sheet.heading} onChange={(event) => sheet.setHeading(event.target.checked)} />
        {labels.heading}
      </label>
      {unused.length ? <p className="anwyn-sheet-import-quiet">{labels.unused(unused.join(", "))}</p> : null}
      <div className="anwyn-sheet-import-feet">
        <button
          type="button"
          className="anwyn-sheet-import-button"
          onClick={() => {
            if (missing < 0) sheet.toCheck();
            else {
              setAsked(true);
              list.current?.querySelectorAll("select")[missing]?.focus();
            }
          }}
        >
          {labels.check}
        </button>
        <button type="button" className="anwyn-sheet-import-button" data-anwyn-tone="plain" onClick={sheet.restart}>
          {labels.other}
        </button>
      </div>
    </>
  );
}
