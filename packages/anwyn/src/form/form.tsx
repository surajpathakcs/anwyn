import { useCallback, useContext, useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { FormContext, type FormShared } from "./context";
import { defaultLabels } from "./labels";
import { Layout, stepsIn } from "./layout";
import type { FormProps } from "./types";
import { useForm } from "./use-form";
import { useSteps } from "./use-steps";

/** Enter in a field of an earlier step means Next, not Send. */
const enters = (event: KeyboardEvent<HTMLFormElement>): boolean =>
  event.key === "Enter" &&
  !event.nativeEvent.isComposing &&
  event.target instanceof HTMLInputElement &&
  !["button", "submit", "reset", "image", "file"].includes(event.target.type);

/** A form that takes you to each mistake, and shows that it is sending. */
export function Form({
  onSubmit,
  check,
  children,
  sent,
  remember,
  labels,
  theme = "auto",
  className,
  ref,
  onChange,
  onBlur,
  onReset,
  onKeyDown,
  onMouseDown,
  ...rest
}: FormProps): ReactElement {
  if (useContext(FormContext)) warnOnce("form-nested", "A Form inside a Form isn't supported.");
  const prefix = useDomId("anwyn-form");
  const form = useRef<HTMLFormElement>(null);
  const setForm = useMergedRefs(ref, form);
  const [buttons, setButtons] = useState(0);
  const register = useCallback(() => {
    setButtons((n) => n + 1);
    return () => setButtons((n) => n - 1);
  }, []);
  const words = { ...defaultLabels, ...labels };

  // The children say how many steps there are, and may themselves ask for the errors.
  const [total, setTotal] = useState(0);
  const steps = useSteps(form, total);
  const state = useForm({ form, steps, prefix, onSubmit, check, remember });
  const content = typeof children === "function" ? children({ errors: state.errors, status: state.status }) : children;
  const found = stepsIn(content);
  if (found.length !== total) setTotal(found.length);

  const shared: FormShared = {
    status: state.status,
    labels: words,
    items: state.items,
    go: state.go,
    back: () => {
      if (state.status !== "sending") steps.go(steps.at - 1);
    },
    register,
  };
  const done = state.status === "sent" && sent !== undefined;

  return (
    <FormContext value={shared}>
      <form
        {...rest}
        ref={setForm}
        noValidate
        className={cx("anwyn-form", className)}
        data-anwyn-theme={theme}
        data-anwyn-status={state.status}
        onSubmit={state.onSubmit}
        onChange={both(onChange, state.onChange)}
        onBlur={both(onBlur, state.onBlur)}
        onReset={both(onReset, state.onReset)}
        onMouseDown={both(onMouseDown, state.onMouseDown)}
        onKeyDown={both(onKeyDown, (event) => {
          if (steps.last || !enters(event)) return;
          event.preventDefault();
          state.next();
        })}
      >
        {done ? (
          <div className="anwyn-form-sent" tabIndex={-1}>
            {sent}
          </div>
        ) : (
          <Layout steps={found} at={steps.at} shared={shared} alone={buttons === 0} next={state.next}>
            {content}
          </Layout>
        )}
        <span role="status" style={srOnly}>
          {state.status === "sending"
            ? words.sending
            : state.status === "sent"
              ? words.sent
              : state.isAway && state.items.length
                ? words.look(state.items.length)
                : ""}
        </span>
      </form>
    </FormContext>
  );
}
