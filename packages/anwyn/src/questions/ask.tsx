import type { ReactElement, RefObject } from "react";
import { srOnly } from "../internal/sr-only";
import { givenOf, pick, pickOwn, write, type Book } from "./answers";
import type { Question, QuestionsLabels } from "./types";

const Tick = (): ReactElement => (
  <svg className="anwyn-questions-tick" viewBox="0 0 16 16" focusable="false" aria-hidden="true">
    <path pathLength="1" d="m3.5 8.5 3 3 6-7" />
  </svg>
);

interface AskProps {
  item: Question;
  book: Book;
  /** Read out with the title. */
  place: string;
  /** Made for this Questions only. */
  id: string;
  field: RefObject<HTMLFieldSetElement | null>;
  labels: Required<QuestionsLabels>;
  isStuck: boolean;
  isBusy: boolean;
  change: (next: (book: Book) => Book) => void;
}

/** One question: real radios or checkboxes, each with its number. */
export function Ask({ item, book, place, id, field, labels, isStuck, isBusy, change }: AskProps): ReactElement {
  const { title, text, options, multiple = false, other = false } = item;
  const given = givenOf(book, item.id);
  const kind = {
    type: multiple ? "checkbox" : "radio",
    // Belongs to no form, so one around it neither sends these nor is sent by them.
    form: `${id}-none`,
    name: `${id}-${item.id}`,
    "aria-describedby": isStuck ? `${id}-note` : undefined,
    "aria-disabled": isBusy || undefined,
  };
  return (
    <fieldset
      ref={field}
      className="anwyn-questions-ask"
      tabIndex={-1}
      aria-describedby={text ? `${id}-text` : undefined}
    >
      <legend>
        <span style={srOnly}>{place}. </span>
        {title}
      </legend>
      {text !== undefined && (
        <div id={`${id}-text`} className="anwyn-questions-text">
          {text}
        </div>
      )}
      <div className="anwyn-questions-options">
        {options.map(({ value, label, text: more }, i) => (
          <label key={value} className="anwyn-questions-option">
            <input
              {...kind}
              value={value}
              checked={given.values.includes(value)}
              onChange={() => change((now) => pick(now, item, value))}
            />
            <span className="anwyn-questions-key" aria-hidden="true">
              {i < 9 ? i + 1 : ""}
            </span>
            <span className="anwyn-questions-words">
              <span>{label}</span>
              {more !== undefined && <span className="anwyn-questions-more">{more}</span>}
            </span>
            <Tick />
          </label>
        ))}
        {other && (
          <div className="anwyn-questions-option">
            <input
              {...kind}
              data-anwyn-own=""
              aria-label={labels.other}
              checked={given.own}
              onChange={(event) => {
                const on = !multiple || event.target.checked;
                change((now) => pickOwn(now, item, on));
                // An arrow that passes over it stays among the radios. A press is there to write.
                const byArrow = event.nativeEvent instanceof MouseEvent && event.nativeEvent.detail === 0;
                if (on && !byArrow) field.current?.querySelector<HTMLInputElement>("[data-anwyn-words]")?.focus();
              }}
            />
            <span className="anwyn-questions-key" aria-hidden="true">
              {options.length < 9 ? options.length + 1 : ""}
            </span>
            <input
              data-anwyn-words=""
              className="anwyn-questions-own"
              type="text"
              form={`${id}-none`}
              autoComplete="off"
              aria-label={labels.other}
              placeholder={labels.other}
              value={given.words}
              readOnly={isBusy}
              onChange={(event) => {
                const words = event.target.value;
                change((now) => write(now, item, words));
              }}
            />
            <Tick />
          </div>
        )}
      </div>
    </fieldset>
  );
}
