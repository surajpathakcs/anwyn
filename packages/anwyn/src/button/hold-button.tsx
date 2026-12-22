import type { CSSProperties, MouseEvent, ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { srOnly } from "../internal/sr-only";
import { Announce } from "./announce";
import { Mark } from "./mark";
import { Shell } from "./shell";
import type { HoldButtonProps } from "./types";
import { useHold } from "./use-hold";
import { useWork } from "./use-work";

/** For what can't be undone: it fills while it's held, and drains if you let go. */
export function HoldButton({
  children,
  onConfirm,
  hold = 1200,
  hint = "Press and hold to confirm",
  labels,
  className,
  style,
  ...rest
}: HoldButtonProps): ReactElement {
  const hintId = useDomId("anwyn-button-hint");
  const work = useWork();
  const blocked = (): boolean => work.running.current || rest.disabled === true;
  const confirm = (): void => work.follow(Promise.resolve(onConfirm()));
  const { holding, handlers } = useHold(hold, blocked, confirm);

  // Fingers, mice and keys hold. A click with none of them comes from a screen reader or a voice, which can't.
  const click = (event: MouseEvent): void => {
    if (event.detail === 0 && !blocked()) confirm();
  };

  return (
    <>
      <Shell
        aria-describedby={hintId}
        {...rest}
        {...handlers}
        onClick={click}
        onContextMenu={(event) => event.preventDefault()}
        state={work.status}
        aria-disabled={work.status === "busy" ? true : rest["aria-disabled"]}
        className={cx("anwyn-button-hold", className)}
        style={{ ...style, "--hold": `${hold}ms` } as CSSProperties}
        {...(holding ? { "data-anwyn-holding": "" } : null)}
      >
        <span className="anwyn-button-words">{children}</span>
        <span className="anwyn-button-fill" aria-hidden="true">
          <span className="anwyn-button-words">{children}</span>
        </span>
        <Mark />
      </Shell>
      <span id={hintId} style={srOnly}>
        {hint}
      </span>
      <Announce status={work.status} labels={labels} />
    </>
  );
}
