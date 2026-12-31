import { useEffect, useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { CheckStep } from "./check-step";
import { labelsOf } from "./labels";
import { MatchStep } from "./match-step";
import { Pick } from "./pick";
import type { SheetImportProps } from "./types";
import { useGlide } from "./use-glide";
import { useSheet } from "./use-sheet";

/** Takes a spreadsheet and gives you clean rows: the columns are matched, and what's wrong is corrected on the spot. */
export function SheetImport({
  columns,
  label,
  onImport,
  maxRows = 10_000,
  dates = "day-first",
  locale = "en-US",
  labels: own,
  theme = "auto",
  className,
  ref,
  ...rest
}: SheetImportProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const inner = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const labels = labelsOf(own);
  const format = new Intl.NumberFormat(locale);
  const number = (value: number): string => format.format(value);
  const sheet = useSheet({ columns, onImport, maxRows, dayFirst: dates === "day-first", labels, number });
  const { step, problem, sending, imported } = sheet;
  // What's left after an import is another list.
  useGlide(inner, `${step} ${String(imported)}`, problem);

  // Each step starts at its title, for the keyboard and for screen readers.
  const before = useRef(step);
  useEffect(() => {
    if (before.current === step) return;
    before.current = step;
    if (step === "file") root.current?.querySelector("input")?.focus();
    else title.current?.focus();
  }, [step]);
  // With nothing right left to import the button goes, and what had the focus with it.
  const wasSending = useRef(false);
  useEffect(() => {
    if (wasSending.current && sending === null && document.activeElement === document.body) title.current?.focus();
    wasSending.current = sending !== null;
  }, [sending]);

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-sheet-import", className)}
      data-anwyn-theme={theme}
      data-anwyn-step={step}
    >
      <div ref={inner} className="anwyn-sheet-import-in">
        {step === "file" ? null : (
          <div className="anwyn-sheet-import-way" aria-hidden="true">
            {["match", "check", "done"].map((each, i, all) => (
              <span key={each} data-anwyn-past={i <= all.indexOf(step) ? "" : undefined} />
            ))}
          </div>
        )}
        {step === "file" ? null : (
          <h3 ref={title} tabIndex={-1} className="anwyn-sheet-import-title">
            {step === "match"
              ? labels.match
              : step === "check"
                ? labels.check
                : labels.done(imported, number(imported))}
          </h3>
        )}
        {step === "file" ? <Pick sheet={sheet} columns={columns} label={label} labels={labels} root={root} /> : null}
        {step === "match" ? <MatchStep sheet={sheet} columns={columns} labels={labels} /> : null}
        {step === "check" ? (
          <CheckStep sheet={sheet} columns={columns} label={label} labels={labels} number={number} />
        ) : null}
        {step === "done" ? (
          <button type="button" className="anwyn-sheet-import-button" data-anwyn-tone="soft" onClick={sheet.restart}>
            {labels.other}
          </button>
        ) : null}
        <p role="alert" className="anwyn-sheet-import-problem">
          {problem}
        </p>
      </div>
    </div>
  );
}
