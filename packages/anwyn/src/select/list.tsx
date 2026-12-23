import { useRef, type ReactElement, type RefObject } from "react";
import { useHighlight } from "../internal/highlight";
import type { Theme } from "../internal/media";
import { Face, Sign } from "./face";
import type { SelectOption } from "./types";
import { useTopLayer, useUnfold } from "./use-unfold";

interface ListProps {
  ref: RefObject<HTMLDivElement | null>;
  button: RefObject<HTMLElement | null>;
  id: string;
  label: string;
  theme: Theme;
  options: readonly SelectOption[];
  chosen: number;
  active: number;
  /** Just chosen: the highlight is off for a moment. */
  blinks: boolean;
  leaving: boolean;
  onPoint: (index: number) => void;
  onChoose: (index: number) => void;
  /** Called when it has finished leaving. */
  onGone: () => void;
}

interface Run {
  name: string | undefined;
  rows: { option: SelectOption; index: number }[];
}

/** Neighbours with the same group, together. */
function runsOf(options: readonly SelectOption[]): Run[] {
  const runs: Run[] = [];
  options.forEach((option, index) => {
    const last = runs.at(-1);
    if (last && last.name === option.group) last.rows.push({ option, index });
    else runs.push({ name: option.group, rows: [{ option, index }] });
  });
  return runs;
}

/** The open list, from the moment it opens until it has left. */
export function List(props: ListProps): ReactElement {
  const { ref: pop, button, id, label, theme, options, chosen, active, blinks, leaving } = props;
  const { onPoint, onChoose, onGone } = props;
  const list = useRef<HTMLDivElement>(null);

  // In this order: it has to be shown to be measured, and laying it has the last word on its scroll.
  useTopLayer(pop, button);
  useHighlight(list, `${id}-${active}`, "");
  useUnfold(pop, list, button, leaving, onGone);

  return (
    <div
      ref={pop}
      popover="manual"
      className="anwyn-select-pop"
      data-anwyn-theme={theme}
      onMouseDown={(event) => event.preventDefault()} // the focus stays on the button
    >
      <div ref={list} className="anwyn-select-list" data-blinks={blinks || undefined}>
        {active < 0 ? null : <div className="anwyn-select-mark" aria-hidden="true" />}
        <div role="listbox" id={`${id}-list`} aria-label={label}>
          {runsOf(options).map(({ name, rows }) => {
            const heading = `${id}-group-${rows[0].index}`;
            return (
              <div
                key={rows[0].index}
                role={name === undefined ? "presentation" : "group"}
                aria-labelledby={name === undefined ? undefined : heading}
              >
                {name === undefined ? null : (
                  <p id={heading} className="anwyn-select-group">
                    {name}
                  </p>
                )}
                {rows.map(({ option, index }) => (
                  <div
                    key={option.value}
                    id={`${id}-${index}`}
                    role="option"
                    aria-selected={index === chosen}
                    aria-disabled={option.disabled ? true : undefined}
                    data-index={index}
                    className="anwyn-select-row"
                    // Not on enter: rows also pass under a resting mouse when the list scrolls.
                    onPointerMove={() => {
                      if (index !== active && !option.disabled) onPoint(index);
                    }}
                    onClick={() => onChoose(index)}
                  >
                    <Face option={option} />
                    <Sign d="m3.5 8.5 3 3 6-7" />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
