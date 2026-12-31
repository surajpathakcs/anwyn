import type { ReactElement } from "react";

const shapes = {
  search: "m10.5 10.5 3 3M7 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9Z",
  filter: "M2.5 4.5h11M4.75 8h6.5M7 11.5h2",
  columns: "M3 3h10v10H3zM6.5 3v10M9.75 3v10",
  cross: "m4.5 4.5 7 7m0-7-7 7",
  up: "M8 13V3.5M4 7.25l4-4 4 4",
  back: "m9.75 4-4 4 4 4",
  on: "m6.25 4 4 4-4 4",
};

export function Sign({ of }: { of: keyof typeof shapes }): ReactElement {
  return (
    <svg className="anwyn-data-table-sign" viewBox="0 0 16 16" aria-hidden="true" data-sign={of}>
      <path d={shapes[of]} />
    </svg>
  );
}
