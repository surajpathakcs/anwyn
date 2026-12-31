import type { MouseEvent, ReactElement } from "react";
import { useFormStatus } from "react-dom";
import { Announce } from "./announce";
import { Mark } from "./mark";
import { Shell } from "./shell";
import type { ButtonProps, PressButtonProps, WithRender } from "./types";
import { isPromise, useWork } from "./use-work";

function PressButton({ children, status, labels, onClick, ...rest }: PressButtonProps): ReactElement {
  const work = useWork();
  const form = useFormStatus();
  const submitting = rest.type === "submit" && form.pending;
  const shown = status ?? (submitting ? "busy" : work.status);

  const press = (event: MouseEvent<HTMLButtonElement>): void => {
    // Busy, not disabled: it keeps the keyboard's focus, but a second press does nothing, submitting included.
    if (shown === "busy" || work.running.current) {
      event.preventDefault();
      return;
    }
    const result = onClick?.(event);
    if (isPromise(result)) work.follow(result);
  };

  return (
    <>
      <Shell {...rest} state={shown} aria-disabled={shown === "busy" ? true : rest["aria-disabled"]} onClick={press}>
        <span className="anwyn-button-words">{children}</span>
        <Mark />
      </Shell>
      <Announce status={shown} labels={labels} />
    </>
  );
}

/**
 * A button with a soft edge that catches the light, and a press you can feel. Return a promise from `onClick` and it
 * shows the work without changing size. Give it an `href` and it's a link.
 */
export function Button(props: WithRender<ButtonProps>): ReactElement;
export function Button(props: ButtonProps): ReactElement;
export function Button(props: ButtonProps): ReactElement {
  if (props.href === undefined && props.render === undefined) return <PressButton {...props} />;
  const { children, ...link } = props;
  return (
    <Shell {...link}>
      <span className="anwyn-button-words">{children}</span>
    </Shell>
  );
}
