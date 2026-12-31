import { useEffect, useRef, type ReactElement, type RefObject } from "react";
import { useHighlight } from "../internal/highlight";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { seen, watchSeen } from "../internal/seen";
import { whenStill } from "../internal/still";
import { parts } from "./match";
import { GAP, place } from "./place";
import type { Row } from "./rows";

interface ListProps {
  field: RefObject<HTMLElement | null>;
  id: string;
  label: string;
  multiple: boolean;
  rows: readonly Row[];
  active: number;
  query: string;
  loading: boolean;
  empty: string;
  leaving: boolean;
  onPoint: (index: number) => void;
  onChoose: (index: number) => void;
  onGone: () => void;
}

/** As tall as the list would like to be, which the stylesheet holds to 18em. */
function heightOf(list: HTMLElement, searching: boolean, tallest: number): number {
  const most = 18 * (parseFloat(getComputedStyle(list).fontSize) || 16);
  // Typing makes it shorter. It's placed as if it hadn't, or it would jump from one side of the field to the other.
  return searching ? tallest || most : Math.min(list.scrollHeight, most);
}

/** Puts the list by the field, at its width. */
function lay(pop: HTMLElement, list: HTMLElement, field: HTMLElement, wanted: number): void {
  const over = field.getBoundingClientRect();
  const view = document.documentElement;
  pop.style.width = `${over.width}px`;
  const { top, height } = seen();
  const { above, room } = place({ top: over.top - top, bottom: over.bottom - top }, wanted, height);
  pop.style.setProperty("--anwyn-combobox-room", `${room}px`);
  pop.style.left = `${Math.max(0, Math.min(over.left, view.clientWidth - over.width))}px`;
  pop.style.top = `${above ? over.top - GAP - list.offsetHeight : over.bottom + GAP}px`;
  pop.toggleAttribute("data-above", above);
}

/** Neighbours with the same group, together. */
function runsOf(rows: readonly Row[]): { name: string | undefined; rows: { row: Row; index: number }[] }[] {
  const runs: ReturnType<typeof runsOf> = [];
  rows.forEach((row, index) => {
    const name = row.create ? undefined : row.option.group;
    const last = runs.at(-1);
    if (last && last.name === name) last.rows.push({ row, index });
    else runs.push({ name, rows: [{ row, index }] });
  });
  return runs;
}

const Sign = ({ d }: { d: string }): ReactElement => (
  <svg className="anwyn-combobox-sign" viewBox="0 0 16 16" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function List(props: ListProps): ReactElement {
  const { field, id, label, multiple, rows, active, query, loading, empty, leaving } = props;
  const { onPoint, onChoose, onGone } = props;
  const pop = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const gone = useLatest(onGone);
  /** The height it's placed by. 0 until it has been laid. */
  const wanted = useRef(0);

  // Shown first, then laid, since it has to be shown to be measured. The highlight scrolls last.
  useIsoLayoutEffect(() => {
    const el = pop.current;
    el?.showPopover();
    return () => el?.hidePopover();
  }, []);
  useIsoLayoutEffect(() => {
    if (!pop.current || !list.current || !field.current) return;
    wanted.current = heightOf(list.current, query.trim() !== "", wanted.current);
    lay(pop.current, list.current, field.current, wanted.current);
  });
  useHighlight(list, active < 0 ? undefined : `${id}-${active}`, rows.map((row) => row.option.value).join("\n"));

  useEffect(() => {
    const target = field.current;
    if (!target) return;
    const follow = (): void => {
      if (pop.current && list.current) lay(pop.current, list.current, target, wanted.current);
    };
    const sized = new ResizeObserver(follow);
    sized.observe(target);
    document.addEventListener("scroll", follow, { capture: true, passive: true });
    window.addEventListener("resize", follow);
    const unwatch = watchSeen(follow);
    return () => {
      unwatch();
      sized.disconnect();
      document.removeEventListener("scroll", follow, { capture: true });
      window.removeEventListener("resize", follow);
    };
  }, [field]);

  useEffect(() => {
    const el = pop.current;
    if (!leaving || !el) return;
    let current = true;
    void whenStill(el).then(() => {
      if (current) gone.current();
    });
    return () => {
      current = false;
    };
  }, [leaving, gone]);

  return (
    <div
      ref={pop}
      popover="manual"
      className="anwyn-combobox-pop"
      data-leaving={leaving || undefined}
      data-bare={(loading && rows.length === 0) || undefined}
      onMouseDown={(event) => event.preventDefault()} // the focus stays in the field
    >
      <div ref={list} className="anwyn-combobox-list" data-searching={query.trim() ? "" : undefined}>
        {active < 0 ? null : <div className="anwyn-combobox-mark" aria-hidden="true" />}
        <div
          role="listbox"
          id={`${id}-list`}
          aria-label={label}
          aria-multiselectable={multiple || undefined}
          aria-busy={loading || undefined}
        >
          {runsOf(rows).map((run) => {
            const heading = `${id}-group-${run.rows[0].index}`;
            return (
              <div
                key={run.rows[0].index}
                role={run.name === undefined ? "presentation" : "group"}
                aria-labelledby={run.name === undefined ? undefined : heading}
              >
                {run.name === undefined ? null : (
                  <p id={heading} className="anwyn-combobox-group">
                    {run.name}
                  </p>
                )}
                {run.rows.map(({ row, index }) => (
                  <div
                    key={row.create ? "create" : `=${row.option.value}`}
                    id={`${id}-${index}`}
                    role="option"
                    aria-selected={row.chosen}
                    aria-disabled={row.disabled || undefined}
                    className="anwyn-combobox-row"
                    data-create={row.create || undefined}
                    // Not on enter: rows also pass under a resting mouse when the list scrolls.
                    onPointerMove={() => {
                      if (index !== active && !row.disabled) onPoint(index);
                    }}
                    onClick={() => onChoose(index)}
                  >
                    {row.create ? <Sign d="M8 3.5v9M3.5 8h9" /> : null}
                    {row.option.icon === undefined ? null : (
                      <span className="anwyn-combobox-icon" aria-hidden="true">
                        {row.option.icon}
                      </span>
                    )}
                    <span className="anwyn-combobox-words">
                      {row.create
                        ? row.option.label
                        : parts(row.option.label, query).map((part, at) =>
                            part.found ? <b key={at}>{part.text}</b> : part.text,
                          )}
                    </span>
                    {row.option.detail === undefined ? null : (
                      <span className="anwyn-combobox-detail">{row.option.detail}</span>
                    )}
                    {row.create ? null : <Sign d="m3.5 8.5 3 3 6-7" />}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        {rows.length === 0 && !loading ? <p className="anwyn-combobox-empty">{empty}</p> : null}
      </div>
    </div>
  );
}
