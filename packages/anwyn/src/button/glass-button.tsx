import { Fragment, useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { Shell } from "./shell";
import type { Action, GlassButtonProps } from "./types";
import { useLens, type Lens } from "./use-lens";

/** Red bends least and blue most, as in real glass. How far each looks, as a share of the height. */
const COLOURS = [
  ["red", 0.6, "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],
  ["green", 0.66, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],
  ["blue", 0.72, "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"],
] as const;

function LensFilter({ id, lens: { width, height, href } }: { id: string; lens: Lens }): ReactElement {
  const box = { x: 0, y: 0, width, height };
  return (
    <svg className="anwyn-button-lens" aria-hidden="true" focusable="false">
      <filter id={id} {...box} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={href} {...box} preserveAspectRatio="none" result="map" />
        {COLOURS.map(([name, share, only]) => (
          <Fragment key={name}>
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={height * share}
              xChannelSelector="R"
              yChannelSelector="G"
            />
            <feColorMatrix values={only} result={name} />
          </Fragment>
        ))}
        <feBlend in="red" in2="green" mode="screen" />
        <feBlend in2="blue" mode="screen" />
      </filter>
    </svg>
  );
}

/** A thick pane of clear glass, for a button that sits on a photograph or a video. Its rim bends what's behind it. */
export function GlassButton({ children, ref, className, style, ...rest }: GlassButtonProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(root, ref);
  const id = useDomId("anwyn-button-lens");
  const lens = useLens(root);
  return (
    <Shell
      // The ref is for a button or a link, whichever this is.
      {...({ ...rest, ref: merged } as Action)}
      theme="light"
      className={cx("anwyn-button-glass", className)}
      style={lens ? ({ "--anwyn-button-lens": `url(#${id})`, ...style } as CSSProperties) : style}
    >
      {lens ? <LensFilter id={id} lens={lens} /> : null}
      <span className="anwyn-button-words">{children}</span>
    </Shell>
  );
}
