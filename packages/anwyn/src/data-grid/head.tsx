import type { ReactElement } from "react";
import type { Column } from "./columns";
import type { Rect } from "./range";

/** The columns' names, with a grip on each to make it wider. */
export function Head<Row>({ columns, rect }: { columns: readonly Column<Row>[]; rect: Rect | null }): ReactElement {
  return (
    <div role="rowgroup" className="anwyn-grid-head">
      <div role="row" aria-rowindex={1} className="anwyn-grid-line">
        {columns.map(({ id: name, header, align, pinned }, i) => (
          <div
            key={name}
            role="columnheader"
            aria-colindex={i + 1}
            className="anwyn-grid-title"
            data-head={i}
            data-end={align === "end" ? "" : undefined}
            data-pinned={pinned ? i : undefined}
            data-on={rect && i >= rect.left && i <= rect.right ? "" : undefined}
            title={header}
            style={pinned ? { insetInlineStart: `var(--pin-${i})` } : undefined}
          >
            <span className="anwyn-grid-text">{header}</span>
            <span className="anwyn-grid-grip" data-grip={i} />
          </div>
        ))}
      </div>
    </div>
  );
}
