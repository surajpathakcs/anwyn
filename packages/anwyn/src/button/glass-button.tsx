import { useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { Dispersion } from "../internal/dispersion";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { Shell } from "./shell";
import type { Action, GlassButtonProps, WithRender } from "./types";
import { useLens, type Lens } from "./use-lens";

function LensFilter({ id, lens: { width, height, href } }: { id: string; lens: Lens }): ReactElement {
  const box = { x: 0, y: 0, width, height };
  return (
    <svg className="anwyn-button-lens" aria-hidden="true" focusable="false">
      <filter id={id} {...box} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={href} {...box} preserveAspectRatio="none" result="map" />
        <Dispersion reach={height * 0.66} />
      </filter>
    </svg>
  );
}

/** A thick pane of clear glass, for a button that sits on a photograph or a video. Its rim bends what's behind it. */
export function GlassButton(props: WithRender<GlassButtonProps>): ReactElement;
export function GlassButton(props: GlassButtonProps): ReactElement;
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
