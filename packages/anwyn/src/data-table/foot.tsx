// Beneath the table: how many there are, what went wrong, and the pages.
import { useState, type ReactElement } from "react";
import { Sign } from "./signs";
import type { DataTableLabels } from "./types";

interface FootProps {
  total: number | undefined;
  /** Undefined for one long list. */
  pageSize: number | undefined;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  hasFailed: boolean;
  onRetry: () => void;
  labels: DataTableLabels;
  locale: string;
}

export function Foot(props: FootProps): ReactElement {
  const { total, pageSize, page, pages, onPage, hasFailed, onRetry, labels, locale } = props;
  const written = (n: number): string => n.toLocaleString(locale);
  const [typed, setTyped] = useState<string | null>(null);
  const go = (): void => {
    const to = Math.round(Number(typed));
    if (typed && to >= 1) onPage(Math.min(pages, to));
    setTyped(null);
  };
  const says =
    total === undefined
      ? hasFailed
        ? ""
        : labels.loading
      : pageSize && pages > 1
        ? labels.range(written((page - 1) * pageSize + 1), written(Math.min(total, page * pageSize)), written(total))
        : labels.count(total, written(total));

  // Never disabled: a button that goes dead under the finger takes the focus with it.
  const turn = (by: -1 | 1): ReactElement => {
    const isEnd = by < 0 ? page <= 1 : page >= pages;
    return (
      <button
        type="button"
        aria-label={by < 0 ? labels.previous : labels.next}
        aria-disabled={isEnd || undefined}
        onClick={() => {
          if (!isEnd) onPage(page + by);
        }}
      >
        <Sign of={by < 0 ? "back" : "on"} />
      </button>
    );
  };
  return (
    <div className="anwyn-data-table-foot">
      <span role="status">{says}</span>
      {hasFailed ? (
        <span role="alert" className="anwyn-data-table-failed">
          {labels.failed}
          <button type="button" onClick={onRetry}>
            {labels.retry}
          </button>
        </span>
      ) : null}
      {pages > 1 ? (
        <div className="anwyn-data-table-pages">
          {turn(-1)}
          <label>
            <span>{labels.page}</span>
            <input
              inputMode="numeric"
              autoComplete="off"
              value={typed ?? String(page)}
              style={{ width: `${String(pages).length + 2}ch` }}
              onFocus={(event) => event.target.select()}
              onChange={(event) => setTyped(event.target.value)}
              onBlur={go}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  // A form around it isn't sent by this.
                  event.preventDefault();
                  go();
                }
              }}
            />
            <span>{labels.of(written(pages))}</span>
          </label>
          {turn(1)}
        </div>
      ) : null}
    </div>
  );
}
