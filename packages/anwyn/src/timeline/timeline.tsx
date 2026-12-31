import { useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { Entry } from "./entry";
import { runs } from "./roll";
import type { TimelineProps } from "./types";
import { useInk } from "./use-ink";
import { Year } from "./year";

/** Entries down a line which is inked as you read, with the year beside you rolling over to the next. */
export function Timeline({
  items,
  label,
  open,
  defaultOpen = [],
  onOpenChange,
  labels,
  theme = "auto",
  className,
  ref,
  ...rest
}: TimelineProps): ReactElement {
  const id = useDomId("anwyn-timeline");
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const [own, setOwn] = useState(defaultOpen);
  const opened = open ?? own;
  const groups = runs(items.map((item) => item.year));
  const reached = useInk(root, JSON.stringify(items.map((item) => [item.id, item.year])));
  const dated = groups.some((group) => group.year);

  const toggle = (entry: string): void => {
    const next = opened.includes(entry) ? opened.filter((other) => other !== entry) : [...opened, entry];
    setOwn(next);
    onOpenChange?.(next);
  };

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-timeline", className)}
      data-anwyn-theme={theme}
      data-dated={dated || undefined}
      data-headed={groups[0]?.year ? true : undefined}
    >
      <div className="anwyn-timeline-in">
        {items.length > 1 ? (
          <div className="anwyn-timeline-line" aria-hidden="true">
            <span />
          </div>
        ) : null}
        {dated ? (
          <Year years={groups.map((group) => group.year ?? "")} at={Math.min(reached.group, groups.length - 1)} />
        ) : null}
        <ol role="list" className="anwyn-timeline-list" aria-label={label}>
          {groups.map((group) => (
            <li key={items[group.from].id} className="anwyn-timeline-group">
              {group.year ? <p className="anwyn-timeline-year">{group.year}</p> : null}
              <ol role="list">
                {items.slice(group.from, group.from + group.length).map((item, i) => (
                  <Entry
                    key={item.id}
                    item={item}
                    id={`${id}-${group.from + i}`}
                    open={opened.includes(item.id)}
                    inked={group.from + i <= reached.entry}
                    current={group.from + i === reached.entry}
                    more={labels?.more ?? "More"}
                    less={labels?.less ?? "Less"}
                    onToggle={() => toggle(item.id)}
                  />
                ))}
              </ol>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
