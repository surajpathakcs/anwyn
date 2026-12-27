import { useMemo, type CSSProperties, type KeyboardEvent, type ReactElement } from "react";
import { warnOnce } from "../internal/dev";
import { inkOn, toOklch, toRgb, type Hsva } from "./colour";
import { parse, write } from "./spelling";
import type { ColorPickerLabels, ColorPickerProps } from "./types";
import type { ColourState } from "./use-colour";

interface Ready {
  color: Hsva;
  label: string;
  /** The same for the same colour, however it's spelt. */
  key: string;
}

const keyOf = (colour: Hsva): string => write(colour, "hex");

/** The ready colours that can be read, each with a name. */
export function useReady(
  swatches: ColorPickerProps["swatches"],
  alpha: boolean,
  name: ColorPickerLabels["name"],
): Ready[] {
  return useMemo(
    () =>
      (swatches ?? []).flatMap((one) => {
        const text = typeof one === "string" ? one : one.color;
        const read = parse(text);
        if (!read) {
          warnOnce(`swatch-${text}`, `ColorPicker can't read the swatch "${text}".`);
          return [];
        }
        const colour = alpha ? read : { ...read, a: 1 };
        return {
          color: colour,
          key: keyOf(colour),
          label: typeof one === "string" ? name(toOklch(toRgb(colour))) : one.label,
        };
      }),
    [swatches, alpha, name],
  );
}

/** Which ready colour this is, or -1. */
export const chosenIn = (ready: readonly Ready[], { colour, text }: ColourState): number =>
  text === "" ? -1 : ready.findIndex(({ key }) => key === keyOf(colour));

const WAY: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

interface SwatchesProps {
  ready: Ready[];
  state: ColourState;
  label: string;
  disabled: boolean;
}

export function Swatches({ ready, state, label, disabled }: SwatchesProps): ReactElement {
  const chosen = chosenIn(ready, state);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const all = [...event.currentTarget.querySelectorAll("button")];
    const from = all.indexOf(event.target as HTMLButtonElement);
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl" && /Left|Right/.test(event.key);
    const by = (WAY[event.key] ?? 0) * (rtl ? -1 : 1);
    const to = event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : (from + by + all.length) % all.length;
    if (from < 0 || (by === 0 && event.key !== "Home" && event.key !== "End")) return;
    event.preventDefault();
    all[to].focus();
    state.choose(ready[to].color);
  };

  return (
    <div className="anwyn-color-swatches" role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {ready.map(({ color, label: name }, i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={i === chosen}
          aria-label={name}
          title={name}
          className="anwyn-color-swatch"
          data-anwyn-ink={inkOn(color)}
          disabled={disabled}
          tabIndex={i === Math.max(0, chosen) ? 0 : -1}
          style={{ "--anwyn-color-own": write(color, "rgb") } as CSSProperties}
          onClick={() => state.choose(color)}
        >
          <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true">
            <path d="m4 8.5 2.75 2.75L12 5.5" pathLength={1} />
          </svg>
        </button>
      ))}
    </div>
  );
}
