import { useMemo, type CSSProperties, type ReactElement } from "react";
import { useHydrated } from "../internal/hydrated";
import { srOnly } from "../internal/sr-only";

/** The figure, each digit a strip that slides to its place. A place keeps its strip, counted from the right. */
export function Figure({ value, format }: { value: number; format: Intl.NumberFormat }): ReactElement {
  const hydrated = useHydrated();
  const digits = useMemo(() => {
    const { locale, numberingSystem } = format.resolvedOptions();
    const plain = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false });
    return Array.from({ length: 10 }, (_, n) => plain.format(n));
  }, [format]);
  const text = Number.isFinite(value) ? format.format(value) : "—";
  const chars = Array.from(text);

  return (
    <div className="anwyn-stat-value">
      <span style={srOnly} suppressHydrationWarning>
        {text}
      </span>
      {/* Plain text from the server, which may spell a currency unlike the browser; the strips a moment later. */}
      <span className="anwyn-stat-face" aria-hidden="true" suppressHydrationWarning>
        {hydrated
          ? chars.map((char, i) => {
              const digit = digits.indexOf(char);
              const place = chars.length - i;
              if (digit < 0) return <span key={`m${place}`}>{char}</span>;
              return (
                <span key={`d${place}`} className="anwyn-stat-digit" style={{ "--d": digit } as CSSProperties}>
                  {char}
                  <span>
                    {digits.map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </span>
                </span>
              );
            })
          : text}
      </span>
    </div>
  );
}
