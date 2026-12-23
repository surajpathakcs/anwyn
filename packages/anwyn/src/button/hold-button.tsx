import type { CSSProperties, MouseEvent, ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { srOnly } from "../internal/sr-only";
import { Announce } from "./announce";
import { Mark } from "./mark";
import { Shell } from "./shell";
import type { HoldButtonProps } from "./types";
import { useHold } from "./use-hold";
import { useNudge } from "./use-nudge";
import { useWork } from "./use-work";

/** For what can't be undone: it fills while it's held. Let go too soon and it drains, and says to keep holding. */
export function HoldButton({
  children,
  onConfirm,
  hold = 1200,
  nudge: nudgeWords = "Keep holding",
  hint = "Press and hold to confirm",
  labels,
  className,
  style,
  ...rest
}: HoldButtonProps): ReactElement {
  const hintId = useDomId("anwyn-button-hint");
  const work = useWork();
  const blocked = (): boolean => work.running.current || rest.disabled === true;
  const { nudging, nudge, forget } = useNudge();
  const confirm = (): void => {
    forget();
    work.follow(Promise.resolve(onConfirm()));
  };
  const { holding, handlers } = useHold(hold, blocked, confirm, nudge);

  // Fingers, mice and keys hold. A click with none of them comes from a screen reader or a voice, which can't.
  const click = (event: MouseEvent): void => {
    if (event.detail === 0 && !blocked()) confirm();
  };

  // Both lie in one place, so the button is wide enough for either and never changes size.
  const words = (
    <span className="anwyn-button-words anwyn-button-either">
      <span className="anwyn-button-words">{children}</span>
      <span className="anwyn-button-nudge" aria-hidden="true">
        {nudgeWords}
      </span>
    </span>
  );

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
        {...(nudging ? { "data-anwyn-nudging": "" } : null)}
      >
        {words}
        <span className="anwyn-button-fill" aria-hidden="true">
          {words}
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
