import type { ReactElement, ReactNode } from "react";
import { contrast, gradeOf, toOklch, toRgb } from "./colour";
import { Eyedropper } from "./eyedropper";
import { Rail } from "./rail";
import { parse } from "./spelling";
import { Square } from "./square";
import { Swatches, chosenIn, useReady } from "./swatches";
import type { ColorPickerLabels, ColorPickerProps } from "./types";
import type { ColourState } from "./use-colour";

interface BoardProps extends Pick<ColorPickerProps, "swatches" | "against"> {
  state: ColourState;
  labels: ColorPickerLabels;
  alpha: boolean;
  disabled: boolean;
  /** The typed value, unless it's somewhere else. */
  children?: ReactNode;
}

/** The contrast of `against` on this colour. Cut, not rounded: 4.49 doesn't pass for 4.5. */
export function Contrast({
  state,
  against,
  labels,
}: Pick<BoardProps, "state" | "against" | "labels">): ReactElement | null {
  const words = against === undefined ? null : parse(against);
  if (!words || state.text === "") return null;
  const ratio = contrast(state.colour, words);
  const grade = gradeOf(ratio);
  return (
    <span className="anwyn-color-contrast" data-anwyn-grade={grade}>
      <span>{(Math.floor(ratio * 10) / 10).toFixed(1)}:1</span>{" "}
      <span className="anwyn-color-grade">{labels.grade[grade]}</span>
    </span>
  );
}

/** The square, the rails, the colour's name and the ready colours. */
export function Board({ state, labels, alpha, disabled, swatches, against, children }: BoardProps): ReactElement {
  const { colour } = state;
  const ready = useReady(swatches, alpha, labels.name);
  const chosen = chosenIn(ready, state);
  const name = chosen < 0 ? labels.name(toOklch(toRgb(colour))) : ready[chosen].label;

  return (
    <>
      <Square state={state} labels={labels} name={name} disabled={disabled} />
      <div className="anwyn-color-rails">
        <Rail
          kind="hue"
          state={state}
          label={labels.hue}
          text={labels.hueValue(Math.round(colour.h), name)}
          disabled={disabled}
        />
        {alpha ? (
          <Rail
            kind="alpha"
            state={state}
            label={labels.opacity}
            text={`${Math.round(colour.a * 100)}%`}
            disabled={disabled}
          />
        ) : null}
      </div>
      <div className="anwyn-color-reading">
        <span className="anwyn-color-chip" data-anwyn-none={state.text === "" ? "" : undefined} aria-hidden="true">
          {against === undefined ? null : <span>Aa</span>}
        </span>
        <span className="anwyn-color-words">
          <span className="anwyn-color-name">{state.text === "" ? "–" : name}</span>
          <Contrast state={state} against={against} labels={labels} />
        </span>
        <Eyedropper state={state} label={labels.eyedropper} disabled={disabled} />
      </div>
      {children}
      {ready.length ? <Swatches ready={ready} state={state} label={labels.swatches} disabled={disabled} /> : null}
    </>
  );
}
