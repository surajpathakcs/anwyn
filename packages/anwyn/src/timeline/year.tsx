import type { CSSProperties, ReactElement } from "react";
import { wheels } from "./roll";

/** The one year that stays beside you, over all the groups' own. For the eyes only: theirs are the ones read out. */
export function Year({ years, at }: { years: readonly string[]; at: number }): ReactElement {
  const columns = wheels(years);
  return (
    <div className="anwyn-timeline-column" aria-hidden="true">
      <div className="anwyn-timeline-wheel">
        {columns ? (
          <span className="anwyn-timeline-digits">
            {columns.map((column, i) => (
              <span key={i} className="anwyn-timeline-digit">
                <span style={{ "--anwyn-timeline-at": column.at[at] } as CSSProperties}>
                  {column.chars.map((char, j) => (
                    <span key={j}>{char}</span>
                  ))}
                </span>
              </span>
            ))}
          </span>
        ) : (
          <span className="anwyn-timeline-fade">
            {years.map((year, i) => (
              <span key={i} data-on={i === at || undefined}>
                {year}
              </span>
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
