import { Fragment, useEffect, useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useReducedMotion } from "../internal/media";
import { useIsoLayoutEffect, useLatest, useMergedRefs } from "../internal/ref";
import { liquefy, type Liquefied } from "./engine";
import { fitWords } from "./picture";
import type { LiquidProps } from "./types";

/** A hero whose words, colour and picture are liquid: they're dragged along by the pointer and flow back. */
export function Liquid({
  text,
  as: Heading = "h1",
  src,
  strength = 1,
  children,
  className,
  ref,
  ...rest
}: LiquidProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs(root, ref);
  const heading = useRef<HTMLHeadingElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const running = useRef<Liquefied | null>(null);
  const still = useReducedMotion();
  const give = useLatest(strength);
  const lines = text.split("\n");
  const longest = Math.max(...lines.map((line) => line.length));

  useEffect(() => {
    if (still || !root.current || !heading.current || !canvas.current) return;
    const liquid = liquefy({
      root: root.current,
      heading: heading.current,
      canvas: canvas.current,
      image: image.current,
      strength: give,
    });
    running.current = liquid;
    return () => {
      liquid?.stop();
      running.current = null;
    };
  }, [still, src, give]);
  // The words, or what a class or a style does to them, may have changed. And their typeface may still be on its way.
  const looks = JSON.stringify([className, rest.style]);
  useIsoLayoutEffect(() => {
    let gone = false;
    const fit = (): void => {
      if (gone || !heading.current) return;
      fitWords(heading.current);
      running.current?.refresh();
    };
    fit();
    void document.fonts.ready.then(fit);
    return () => {
      gone = true;
    };
  }, [text, looks]);

  return (
    <section {...rest} ref={merged} className={cx("anwyn-liquid", className)}>
      {src !== undefined ? <img ref={image} className="anwyn-liquid-image" src={src} alt="" decoding="async" /> : null}
      <div className="anwyn-liquid-room">
        <Heading
          ref={heading}
          className="anwyn-liquid-words"
          // A good guess until it can be measured.
          style={{ "--anwyn-liquid-fit": (1 / (longest * 0.56)).toFixed(4) } as CSSProperties}
        >
          {lines.map((line, i) => (
            <Fragment key={i}>
              <span>
                <span data-line="">{line}</span>
              </span>{" "}
            </Fragment>
          ))}
        </Heading>
      </div>
      <canvas key={`${src ?? ""}${still ? " still" : ""}`} ref={canvas} aria-hidden="true" />
      {children !== undefined ? <div className="anwyn-liquid-over">{children}</div> : null}
    </section>
  );
}
