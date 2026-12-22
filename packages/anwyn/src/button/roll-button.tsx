import type { CSSProperties, ReactElement } from "react";
import { cx } from "../internal/cx";
import { srOnly } from "../internal/sr-only";
import { toLetters } from "./letters";
import { Shell } from "./shell";
import type { RollButtonProps } from "./types";

const arrow = (
  <svg viewBox="0 0 24 24" focusable="false">
    <path d="M7.5 16.5 16.5 7.5M8.5 7.5h8v8" />
  </svg>
);

/** Its letters roll, its arrow flies through, and the disc behind the arrow floods the whole button. */
export function RollButton({ children, icon = arrow, className, ...rest }: RollButtonProps): ReactElement {
  return (
    <Shell {...rest} className={cx("anwyn-button-roll", className)}>
      <span className="anwyn-button-flood" />
      <span style={srOnly}>{children}</span>
      <span className="anwyn-button-letters" aria-hidden="true">
        {toLetters(children).map((letter, i) => (
          <span key={i} data-letter={letter} style={{ "--i": i } as CSSProperties}>
            {letter}
          </span>
        ))}
      </span>
      <span className="anwyn-button-disc" aria-hidden="true">
        <span>{icon}</span>
        <span>{icon}</span>
      </span>
    </Shell>
  );
}
