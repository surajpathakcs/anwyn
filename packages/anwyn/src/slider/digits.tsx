import type { CSSProperties, ReactElement } from "react";

const figures = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Text whose figures roll as they change. Seen only: say it some other way. */
export function Digits({ text }: { text: string }): ReactElement {
  const chars = Array.from(text);
  return (
    <span className="anwyn-slider-digits" aria-hidden="true">
      {chars.map((char, i) =>
        // Keyed from the end, so the ones stay the ones when a figure is added.
        char >= "0" && char <= "9" ? (
          <span
            key={chars.length - i}
            className="anwyn-slider-wheel"
            style={{ "--anwyn-slider-figure": Number(char) } as CSSProperties}
          >
            {figures.map((n) => (
              <span key={n} data-figure={n} />
            ))}
          </span>
        ) : (
          <span key={`mark-${chars.length - i}`}>{char}</span>
        ),
      )}
    </span>
  );
}
