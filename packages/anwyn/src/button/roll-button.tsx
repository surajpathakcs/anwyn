import type { CSSProperties, ReactElement } from "react";
import { cx } from "../internal/cx";
import { srOnly } from "../internal/sr-only";
import { Disc } from "./arrow";
import { toLetters } from "./letters";
import { Shell } from "./shell";
import type { RollButtonProps, WithRender } from "./types";

/** Its letters roll, its arrow flies through, and the disc behind the arrow floods the whole button. */
export function RollButton(props: WithRender<RollButtonProps>): ReactElement;
export function RollButton(props: RollButtonProps): ReactElement;
export function RollButton({ children, icon, className, ...rest }: RollButtonProps): ReactElement {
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
      <Disc icon={icon} />
    </Shell>
  );
}
