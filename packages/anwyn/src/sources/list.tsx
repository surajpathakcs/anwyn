import { useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { Picture } from "./card";
import { useAround, useLit, useOrder, type Around } from "./context";
import { siteOf } from "./numbers";
import type { Source, SourceListProps } from "./types";

function Row({ source, n, fresh, store }: { source: Source; n: number; fresh: boolean; store: Around["store"] }) {
  const { id, title, href, site = siteOf(href), picture } = source;
  const isLit = useLit(store, "text", [id]);
  const inside = (
    <>
      <span className="anwyn-sources-number">{n}</span>
      <span className="anwyn-sources-names">
        <span className="anwyn-sources-title">{title}</span>
        {site !== undefined && <span className="anwyn-sources-site">{site}</span>}
      </span>
      {picture !== undefined && picture !== "" && <Picture src={picture} />}
    </>
  );
  const light = {
    className: "anwyn-sources-row",
    onPointerEnter: () => store.light("list", [id]),
    onPointerLeave: () => store.light("list", []),
  };
  return (
    <li data-anwyn-lit={isLit ? "" : undefined} data-anwyn-fresh={fresh ? "" : undefined}>
      {href === undefined ? (
        <span {...light}>{inside}</span>
      ) : (
        <a
          {...light}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onFocus={() => store.light("list", [id])}
          onBlur={() => store.light("list", [])}
        >
          {inside}
        </a>
      )}
    </li>
  );
}

/** What the text has cited so far, by number. Put it after the text. */
export function SourceList({ className, ...rest }: SourceListProps): ReactElement | null {
  const around = useAround();
  useOrder(around?.store);
  const cited = (around?.store.soFar() ?? []).filter((id) => around?.byId.has(id));
  // Those that were there from the start do not arrive.
  const [first] = useState(() => new Set(cited));
  if (!around || cited.length === 0) return null;
  return (
    <ol role="list" aria-label={around.labels.list} {...rest} className={cx("anwyn-sources-list", className)}>
      {cited.map((id, i) => {
        const source = around.byId.get(id);
        return source && <Row key={id} source={source} n={i + 1} fresh={!first.has(id)} store={around.store} />;
      })}
    </ol>
  );
}
