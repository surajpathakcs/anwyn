import { Fragment, type ReactElement } from "react";

/** Red bends least and blue most, as in real glass. */
const COLOURS = [
  ["red", 0.9, "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],
  ["green", 1, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],
  ["blue", 1.1, "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"],
] as const;

/** The end of an svg filter: bends the picture by the result named "map", as far as `reach` px, each colour its own way. */
export function Dispersion({ reach }: { reach: number }): ReactElement {
  return (
    <>
      {COLOURS.map(([name, share, only]) => (
        <Fragment key={name}>
          <feDisplacementMap
            in="SourceGraphic"
            in2="map"
            scale={reach * share}
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feColorMatrix values={only} result={name} />
        </Fragment>
      ))}
      <feBlend in="red" in2="green" mode="screen" />
      <feBlend in2="blue" mode="screen" />
    </>
  );
}
