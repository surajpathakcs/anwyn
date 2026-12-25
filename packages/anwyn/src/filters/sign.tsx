import type { ReactElement } from "react";

const SIGNS = {
  plus: "M8 3.5v9M3.5 8h9",
  cross: "m4.75 4.75 6.5 6.5m0-6.5-6.5 6.5",
  tick: "m3.5 8.5 3 3 6-7",
  on: "m6.5 4 4 4-4 4",
  back: "m9.5 4-4 4 4 4",
  look: "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm3.25-1.25 3.25 3.25",
};

export function Sign({ is }: { is: keyof typeof SIGNS }): ReactElement {
  return (
    <svg className="anwyn-filters-sign" viewBox="0 0 16 16" data-anwyn-sign={is} focusable="false" aria-hidden="true">
      <path d={SIGNS[is]} />
    </svg>
  );
}
