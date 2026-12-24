import { useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { step } from "./keys";
import { Thumb } from "./thumb";
import type { ColorPickerLabels } from "./types";
import type { ColourState } from "./use-colour";
import { useDrag } from "./use-drag";

interface SquareProps {
  state: ColourState;
  labels: ColorPickerLabels;
  /** What the colour is called. */
  name: string;
  disabled: boolean;
}

const percent = (x: number): number => Math.round(x * 100);

/** Saturation across, brightness up. Two sliders under one thumb: left and right move one, up and down the other. */
export function Square({ state, labels, name, disabled }: SquareProps): ReactElement {
  const { s, v } = state.colour;
  const root = useRef<HTMLDivElement>(null);
  const [upright, setUpright] = useState(false);
  const drag = useDrag({
    disabled,
    onPlace: (x, y) => state.change({ s: x, v: 1 - y }),
    onEnd: state.commit,
    onCancel: state.undo,
  });

  const onKey = (event: KeyboardEvent<HTMLInputElement>, isUpright: boolean): boolean => {
    const { key, shiftKey } = event;
    if (key === "Escape") return drag.drop();
    const vertical = key === "ArrowUp" || key === "ArrowDown" || key.startsWith("Page");
    const goes = vertical || (isUpright && !key.startsWith("Arrow"));
    const to = step(key, shiftKey, percent(goes ? v : s), 100);
    if (to === null) return false;
    state.change(goes ? { v: to / 100 } : { s: to / 100 });
    if (goes !== isUpright) {
      // The slider that moved is the one that is read.
      setUpright(goes);
      root.current?.querySelectorAll("input")[goes ? 1 : 0].focus({ preventScroll: true });
    }
    return true;
  };
  const shared = { max: 100, disabled, text: labels.place(percent(s), percent(v), name) };

  return (
    <div ref={root} className="anwyn-color-square" data-anwyn-held={drag.heldBy} onPointerDown={drag.onPointerDown}>
      <span className="anwyn-color-thumb" aria-hidden="true" />
      <Thumb
        {...shared}
        label={labels.saturation}
        value={percent(s)}
        stops={!upright}
        onMove={(to) => state.change({ s: to / 100 })}
        onEnd={() => {
          if (!drag.heldBy) state.commit();
        }}
        onKey={(event) => onKey(event, false)}
      />
      <Thumb
        {...shared}
        label={labels.brightness}
        value={percent(v)}
        upright
        stops={upright}
        onMove={(to) => state.change({ v: to / 100 })}
        onEnd={() => {
          if (!drag.heldBy) state.commit();
        }}
        onKey={(event) => onKey(event, true)}
      />
    </div>
  );
}
