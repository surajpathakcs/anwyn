// What a filter is set with, by its kind. Each change counts at once.
import { useState, type ReactElement } from "react";
import type { DataTableColumn, DataTableFilter, DataTableLabels } from "./types";
import { plain, type Choice } from "./values";

/** With more choices than this there's a line to find one in. */
const FEW = 8;
/** No list is longer: past this, finding is quicker than scrolling. */
const MOST = 200;

interface EditorProps<Row> {
  column: DataTableColumn<Row>;
  filter: DataTableFilter | undefined;
  choices: () => Choice[];
  onChange: (filter: DataTableFilter) => void;
  labels: DataTableLabels;
  locale: string;
}

export function Editor<Row>({ column, filter, choices, onChange, labels, locale }: EditorProps<Row>): ReactElement {
  // As they were when it opened, so nothing moves under the pointer.
  const [list] = useState(() => (column.filter === "choice" ? choices() : []));
  if (column.filter === "choice") {
    const values = filter?.kind === "choice" ? filter.values : [];
    return <Choices list={list} values={values} labels={labels} locale={locale} onChange={onChange} />;
  }
  if (column.filter === "text") {
    return (
      <label className="anwyn-data-table-field">
        <span>{labels.contains}</span>
        <input
          type="text"
          autoComplete="off"
          value={filter?.kind === "text" ? filter.text : ""}
          onChange={(event) => onChange({ kind: "text", text: event.target.value })}
        />
      </label>
    );
  }
  return (
    <Ends kind={column.filter === "date" ? "date" : "number"} filter={filter} labels={labels} onChange={onChange} />
  );
}

interface ChoicesProps extends Pick<EditorProps<never>, "labels" | "locale" | "onChange"> {
  list: readonly Choice[];
  values: readonly string[];
}

function Choices({ list, values, labels, locale, onChange }: ChoicesProps): ReactElement {
  const [text, setText] = useState("");
  const wanted = plain(text.trim());
  const found = list.filter(({ label }) => plain(label).includes(wanted));
  return (
    <>
      {list.length > FEW ? (
        <input
          type="search"
          autoComplete="off"
          aria-label={labels.find}
          placeholder={labels.find}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      ) : null}
      <ul>
        {found.slice(0, MOST).map(({ value, label, count }) => (
          <li key={value}>
            <label>
              <input
                type="checkbox"
                checked={values.includes(value)}
                onChange={(event) =>
                  onChange({
                    kind: "choice",
                    values: event.target.checked ? [...values, value] : values.filter((one) => one !== value),
                  })
                }
              />
              <span>{label}</span>
              {count === undefined ? null : <small>{count.toLocaleString(locale)}</small>}
            </label>
          </li>
        ))}
      </ul>
      {found.length === 0 ? <p>{labels.nothing}</p> : null}
    </>
  );
}

interface EndsProps extends Pick<EditorProps<never>, "filter" | "labels" | "onChange"> {
  kind: "number" | "date";
}

function Ends({ kind, filter, labels, onChange }: EndsProps): ReactElement {
  const held = filter?.kind === kind ? filter : undefined;
  // What's typed, such as "12." on its way to 12.5.
  const [ends, setEnds] = useState({ from: String(held?.from ?? ""), to: String(held?.to ?? "") });
  const set = (part: Partial<typeof ends>): void => {
    const next = { ...ends, ...part };
    setEnds(next);
    if (kind === "date") {
      onChange({ kind, from: next.from || undefined, to: next.to || undefined });
      return;
    }
    const number = (text: string): number | undefined =>
      text.trim() === "" || Number.isNaN(Number(text)) ? undefined : Number(text);
    onChange({ kind, from: number(next.from), to: number(next.to) });
  };
  return (
    <div className="anwyn-data-table-ends">
      {(["from", "to"] as const).map((end) => (
        <label key={end} className="anwyn-data-table-field">
          <span>{labels[end]}</span>
          <input
            type={kind}
            step={kind === "number" ? "any" : undefined}
            inputMode={kind === "number" ? "decimal" : undefined}
            value={ends[end]}
            onChange={(event) => set({ [end]: event.target.value })}
          />
        </label>
      ))}
    </div>
  );
}
