import { useId, useState, type ReactElement } from "react";
import { Cell } from "./cell";
import type { SheetColumn, SheetImportLabels } from "./types";
import type { Sheet } from "./use-sheet";

const PAGE = 25;

interface CheckStepProps {
  sheet: Sheet;
  columns: readonly SheetColumn[];
  label: string;
  labels: SheetImportLabels;
  number: (value: number) => string;
}

/** Every row, with what's wrong beside it, to be corrected on the spot. */
export function CheckStep({ sheet, columns, label, labels, number }: CheckStepProps): ReactElement {
  const id = useId();
  const { lines, checked, sending, imported } = sheet;
  const isWrong = (i: number): boolean => Object.keys(checked[i].wrong).length > 0;
  const wrong = lines.filter((_, i) => isWrong(i)).length;
  const right = lines.length - wrong;

  // A row that has just been corrected stays where it is, or the next one would jump under the hands.
  const wrongNow = (): ReadonlySet<number> => new Set(lines.filter((_, i) => isWrong(i)).map(({ at }) => at));
  const [only, setOnly] = useState<ReadonlySet<number> | null>(() => (wrong ? wrongNow() : null));
  const [page, setPage] = useState(0);
  // After an import, what is left is another list.
  const [seen, setSeen] = useState(imported);
  if (seen !== imported) {
    setSeen(imported);
    setOnly(wrong ? wrongNow() : null);
    setPage(0);
  }
  const listed = lines.map((line, i) => ({ line, i })).filter(({ line }) => !only || only.has(line.at));
  const pages = Math.max(1, Math.ceil(listed.length / PAGE));
  const at = Math.min(page, pages - 1);
  const busy = sending !== null;
  // The arrows aren't disabled at an end, which would drop the focus of whoever just got there.
  const turn = (to: number): void => {
    if (!busy && to >= 0 && to < pages) setPage(to);
  };

  return (
    <>
      <div className="anwyn-sheet-import-bar">
        <p role="status">
          {imported ? `${labels.done(imported, number(imported))}. ` : null}
          {wrong ? labels.look(number(wrong), number(lines.length)) : labels.ready(right, number(right))}
        </p>
        {wrong || only ? (
          <label className="anwyn-sheet-import-check">
            <input
              type="checkbox"
              checked={only !== null}
              onChange={(event) => {
                setOnly(event.target.checked ? wrongNow() : null);
                setPage(0);
              }}
            />
            {labels.only}
          </label>
        ) : null}
      </div>
      <div className="anwyn-sheet-import-scroll" inert={busy}>
        <table aria-label={label}>
          <thead>
            <tr>
              <th scope="col">{labels.row}</th>
              {columns.map((column) => (
                <th key={column.id} scope="col" data-anwyn-kind={column.kind}>
                  {column.name}
                </th>
              ))}
              <td />
            </tr>
          </thead>
          <tbody>
            {listed.slice(at * PAGE, (at + 1) * PAGE).map(({ line, i }) => {
              const row = number(line.at);
              return (
                <tr key={line.at} data-anwyn-wrong={isWrong(i) ? "" : undefined}>
                  <th scope="row">
                    <span className="anwyn-sheet-import-name">{labels.row} </span>
                    {row}
                  </th>
                  {columns.map((column, c) => (
                    <td key={column.id}>
                      <span className="anwyn-sheet-import-name" aria-hidden="true">
                        {column.name}
                      </span>
                      <Cell
                        column={column}
                        text={line.cells[c]}
                        wrong={checked[i].wrong[column.id]}
                        label={`${column.name}, ${labels.row.toLowerCase()} ${row}`}
                        id={`${id}-${String(line.at)}-${column.id}`}
                        onChange={(text) => sheet.edit(line.at, c, text)}
                      />
                    </td>
                  ))}
                  <td>
                    <button
                      type="button"
                      className="anwyn-sheet-import-drop"
                      aria-label={labels.leaveOut(row)}
                      onClick={(event) => {
                        // The focus goes to the next row's cross, not to the top of the page.
                        const here = event.currentTarget.closest("tr");
                        const next = here?.nextElementSibling ?? here?.previousElementSibling;
                        const title = here?.closest(".anwyn-sheet-import")?.querySelector("h3");
                        (next?.querySelector("button") ?? title)?.focus();
                        sheet.leaveOut(line.at);
                      }}
                    >
                      <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.500" aria-hidden="true">
                        <path d="m2.500 2.500 7 7m0-7-7 7" strokeLinecap="round" />
                      </svg>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pages > 1 ? (
        <nav className="anwyn-sheet-import-pages" aria-label={labels.page}>
          <button
            type="button"
            aria-label={labels.previous}
            aria-disabled={at === 0 || busy}
            onClick={() => turn(at - 1)}
          >
            ‹
          </button>
          <span>{labels.pageOf(number(at + 1), number(pages))}</span>
          <button
            type="button"
            aria-label={labels.next}
            aria-disabled={at === pages - 1 || busy}
            onClick={() => turn(at + 1)}
          >
            ›
          </button>
        </nav>
      ) : null}
      <div className="anwyn-sheet-import-feet">
        {right > 0 ? (
          <button
            type="button"
            className="anwyn-sheet-import-button"
            data-anwyn-tone={wrong ? "soft" : undefined}
            aria-disabled={busy}
            onClick={() => {
              if (!busy) void sheet.send();
            }}
          >
            {busy
              ? labels.importing
              : wrong
                ? labels.importRight(right, number(right))
                : labels.import(right, number(right))}
          </button>
        ) : null}
        {busy ? (
          <progress aria-label={labels.importing} value={sending || undefined} max={1} />
        ) : imported ? (
          <button type="button" className="anwyn-sheet-import-button" data-anwyn-tone="plain" onClick={sheet.restart}>
            {labels.other}
          </button>
        ) : (
          <button type="button" className="anwyn-sheet-import-button" data-anwyn-tone="plain" onClick={sheet.toMatch}>
            {labels.back}
          </button>
        )}
      </div>
    </>
  );
}
