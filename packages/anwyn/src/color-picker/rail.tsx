import type { ReactElement } from "react";
import { step } from "./keys";
import { Thumb } from "./thumb";
import type { ColourState } from "./use-colour";
import { useDrag } from "./use-drag";

interface RailProps {
  kind: "hue" | "alpha";
  state: ColourState;
  label: string;
  /** What a screen reader reads for it. */
  text: string;
  disabled: boolean;
}

const STEPS = { hue: 360, alpha: 100 };

/** A rail for the hue, or for how solid the colour is. */
export function Rail({ kind, state, label, text, disabled }: RailProps): ReactElement {
  const max = STEPS[kind];
  const value = Math.round(kind === "hue" ? state.colour.h : state.colour.a * 100);
  const move = (to: number): void => state.change(kind === "hue" ? { h: to } : { a: to / 100 });
  const drag = useDrag({
    disabled,
    onPlace: (x) => move(x * max),
    onEnd: state.commit,
    onCancel: state.undo,
  });

  return (
    <div
      className="anwyn-color-rail"
      data-anwyn-kind={kind}
      data-anwyn-held={drag.heldBy}
      onPointerDown={drag.onPointerDown}
    >
      <span className="anwyn-color-bed" aria-hidden="true" />
      <div className="anwyn-color-lane" data-anwyn-lane="">
        <span className="anwyn-color-thumb" aria-hidden="true" />
        <Thumb
          label={label}
          text={text}
          value={value}
          max={max}
          disabled={disabled}
          onMove={move}
          onEnd={() => {
            if (!drag.heldBy) state.commit();
          }}
          onKey={(event) => {
            if (event.key === "Escape") return drag.drop();
            const to = step(event.key, event.shiftKey, value, max);
            if (to !== null) move(to);
            return to !== null;
          }}
        />
      </div>
    </div>
  );
}
