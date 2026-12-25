import type { CSSProperties, ReactElement, ReactNode } from "react";

export type Drawn = "list" | "photos" | "messages" | "search" | "chart";

/** A part that settles into place after the ones before it. */
function Part({ i, children }: { i: number; children: ReactNode }): ReactElement {
  return (
    <g className="anwyn-empty-part" style={{ "--i": i } as CSSProperties}>
      {children}
    </g>
  );
}

const row = (y: number, long: number, i: number): ReactElement => (
  <Part i={i}>
    <rect className="anwyn-empty-card" x="22" y={y} width="116" height="26" rx="8" />
    <circle className="anwyn-empty-tint" cx="37" cy={y + 13} r="6.5" />
    <path d={`M51 ${y + 10}h${long}`} />
    <path className="anwyn-empty-faint" d={`M51 ${y + 17}h${long * 0.6}`} />
  </Part>
);

/** A small print: a sky, a sun and two hills. */
const print = (x: number, y: number, tilt: number, i: number): ReactElement => (
  <Part i={i}>
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <rect className="anwyn-empty-card" x="-28" y="-33" width="56" height="66" rx="5" />
      <rect className="anwyn-empty-wash" x="-22" y="-27" width="44" height="42" rx="2" />
      <circle className="anwyn-empty-tint" cx="9" cy="-15" r="5" />
      <path d="M-22 11 -8 -5 3 8 10 1 22 13" />
      <path className="anwyn-empty-faint" d="M-14 24h28" />
    </g>
  </Part>
);

const drawings: Record<Drawn, ReactElement> = {
  list: (
    <>
      {row(10, 62, 0)}
      {row(43, 44, 1)}
      <Part i={2}>
        <rect className="anwyn-empty-dashed" x="22" y="76" width="116" height="26" rx="8" />
        <path d="M75 89h10M80 84v10" />
      </Part>
    </>
  ),
  photos: (
    <>
      {print(48, 60, -10, 0)}
      {print(112, 60, 10, 1)}
      {print(80, 54, -1, 2)}
    </>
  ),
  messages: (
    <>
      <Part i={0}>
        <path
          className="anwyn-empty-card"
          d="M28 16h66a10 10 0 0 1 10 10v16a10 10 0 0 1-10 10H40l-14 9 3-11a10 10 0 0 1-11-10V26a10 10 0 0 1 10-10z"
        />
        <path d="M31 30h56" />
        <path className="anwyn-empty-faint" d="M31 39h36" />
      </Part>
      <Part i={2}>
        <path
          className="anwyn-empty-wash anwyn-empty-line"
          d="M132 58H82a10 10 0 0 0-10 10v14a10 10 0 0 0 10 10h38l14 10-3-11a10 10 0 0 0 11-9V68a10 10 0 0 0-10-10z"
        />
        <circle className="anwyn-empty-tint" cx="95" cy="75" r="3.5" />
        <circle className="anwyn-empty-tint" cx="107" cy="75" r="3.5" />
        <circle className="anwyn-empty-tint" cx="119" cy="75" r="3.5" />
      </Part>
    </>
  ),
  search: (
    <>
      <Part i={0}>
        <path className="anwyn-empty-faint" d="M24 26h78M24 42h50M24 58h38M24 74h46M24 90h90" />
      </Part>
      <Part i={2}>
        <path className="anwyn-empty-handle" d="m111 77 20 20" />
        <circle className="anwyn-empty-card" cx="94" cy="60" r="26" />
        <circle className="anwyn-empty-wash" cx="94" cy="60" r="19" />
        <path d="M82 56a13 13 0 0 1 9-9" />
      </Part>
    </>
  ),
  chart: (
    <>
      <path className="anwyn-empty-faint" d="M22 98h116" />
      {[34, 50, 42, 66].map((tall, i) => (
        <Part key={i} i={i}>
          <rect className="anwyn-empty-card" x={30 + i * 22} y={98 - tall} width="14" height={tall} rx="4" />
        </Part>
      ))}
      <Part i={4}>
        <rect className="anwyn-empty-dashed" x="118" y="18" width="14" height="80" rx="4" />
        <path className="anwyn-empty-course" d="M37 52 59 36 81 42 103 20" />
        <circle className="anwyn-empty-tint" cx="103" cy="20" r="4.5" />
      </Part>
    </>
  ),
};

export const isDrawn = (picture: unknown): picture is Drawn => typeof picture === "string" && picture in drawings;

export function Picture({ name }: { name: Drawn }): ReactElement {
  return (
    <svg viewBox="0 0 160 112" aria-hidden="true" focusable="false">
      {drawings[name]}
    </svg>
  );
}
