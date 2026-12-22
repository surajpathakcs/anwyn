import { useMemo, useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useInView } from "../internal/in-view";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import type { CounterProps } from "./types";
import { useWheels } from "./use-wheels";

/** A number whose digits roll like the wheels of a counter, up when it grows and down when it shrinks. */
export function Counter({
  value,
  from,
  format: options,
  locale = "en-US",
  className,
  ref,
  ...rest
}: CounterProps): ReactElement {
  const root = useRef<HTMLSpanElement>(null);
  const merged = useMergedRefs(root, ref);
  const seen = useInView(root, { once: true, threshold: 0.5 });
  // Options are usually written inline, so they're compared by what they say.
  const wanted = JSON.stringify(options);
  const format = useMemo(
    () => new Intl.NumberFormat(locale, wanted ? (JSON.parse(wanted) as Intl.NumberFormatOptions) : undefined),
    [locale, wanted],
  );
  const { digits, wheels, drop } = useWheels(seen || from === undefined ? value : from, format);

  return (
    <span {...rest} ref={merged} className={cx("anwyn-counter", className)}>
      {/* A server and a browser may know different spellings of a currency; the next change settles it. */}
      <span style={srOnly} suppressHydrationWarning>
        {format.format(value)}
      </span>
      <span className="anwyn-counter-face" aria-hidden="true">
        {wheels.map((wheel) => (
          <span
            suppressHydrationWarning
            key={wheel.key}
            className={wheel.kind === "digit" ? "anwyn-counter-wheel" : "anwyn-counter-mark"}
            data-leaving={wheel.leaving || undefined}
            style={wheel.kind === "digit" ? ({ "--anwyn-counter-turn": wheel.turn } as CSSProperties) : undefined}
            onAnimationEnd={wheel.leaving ? () => drop(wheel.key) : undefined}
          >
            {wheel.kind === "mark"
              ? wheel.text
              : digits.map((digit, n) => (
                  <span key={n} style={{ "--n": n } as CSSProperties}>
                    {digit}
                  </span>
                ))}
          </span>
        ))}
      </span>
    </span>
  );
}
