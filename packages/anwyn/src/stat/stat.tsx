import { useMemo, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { srOnly } from "../internal/sr-only";
import { changeOf } from "./change";
import { Figure } from "./figure";
import { lineOf } from "./line";
import type { StatGroupProps, StatLabels, StatProps } from "./types";

const words: StatLabels = {
  up: "Up",
  down: "Down",
  same: "No change",
  was: "was",
  points: "points",
  better: "better",
  worse: "worse",
};

const marks = { up: "M6 2.5 10.5 9h-9z", down: "M6 9.5 1.5 3h9z", same: "M2 5h8v2H2z" };

/** A figure with its story: what it was, which way it went, and whether that's good. */
export function Stat({
  label,
  value,
  format: options,
  locale = "en-US",
  was,
  better,
  line,
  note,
  labels,
  theme = "auto",
  className,
  ...rest
}: StatProps): ReactElement {
  // Options are usually written inline, so they're compared by what they say.
  const wanted = JSON.stringify(options);
  const format = useMemo(
    () => new Intl.NumberFormat(locale, wanted ? (JSON.parse(wanted) as Intl.NumberFormatOptions) : undefined),
    [locale, wanted],
  );
  const say = { ...words, ...labels };
  const change = was === undefined ? null : changeOf(value, was, format, say.points, better);
  const drawn = line ? lineOf(line) : null;

  return (
    <div
      {...rest}
      className={cx("anwyn-stat", className)}
      data-anwyn-theme={theme}
      data-anwyn-tone={change?.tone ?? "plain"}
      data-anwyn-line={drawn ? "" : undefined}
    >
      <div className="anwyn-stat-label">{label}</div>
      <Figure value={value} format={format} />
      {change && was !== undefined ? (
        <div className="anwyn-stat-story">
          <span className="anwyn-stat-change">
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d={marks[change.way]} />
            </svg>
            {change.way === "same" ? say.same : `${say[change.way]} ${change.by}`}
            {change.tone === "plain" ? null : (
              <span style={srOnly}>, {change.tone === "good" ? say.better : say.worse}</span>
            )}
          </span>{" "}
          {change.way === "same" ? null : (
            <span className="anwyn-stat-was" suppressHydrationWarning>
              {say.was} {format.format(was)}
            </span>
          )}
        </div>
      ) : null}
      {note === undefined ? null : <div className="anwyn-stat-note">{note}</div>}
      {drawn ? (
        <div className="anwyn-stat-line" aria-hidden="true">
          <svg viewBox="0 0 100 40" preserveAspectRatio="none">
            <path className="anwyn-stat-area" d={`${drawn.path}V40H0Z`} />
            <path d={drawn.path} />
          </svg>
          <span style={{ top: `${drawn.end}%` }} />
        </div>
      ) : null}
    </div>
  );
}

/** Several figures on one ground, a hairline between them, as many across as fit. */
export function StatGroup({ theme = "auto", className, children, ...rest }: StatGroupProps): ReactElement {
  return (
    <div {...rest} className={cx("anwyn-stat-group", className)} data-anwyn-theme={theme}>
      <div>{children}</div>
    </div>
  );
}
