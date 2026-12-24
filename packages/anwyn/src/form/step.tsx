import { useContext, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { StepContext } from "./context";
import type { FormStepProps } from "./types";

/** One step's worth of fields. The others stay in the page, out of sight and reach, so nothing typed is lost. */
export function FormStep({ title, children, className, ...rest }: FormStepProps): ReactElement {
  const step = useContext(StepContext);
  const away = step ? !step.shown : false;
  return (
    <fieldset
      tabIndex={step ? -1 : undefined}
      {...rest}
      className={cx("anwyn-form-step", className)}
      data-anwyn-form-step=""
      hidden={away || rest.hidden}
      inert={away || rest.inert}
    >
      <legend className="anwyn-form-title">{title}</legend>
      {children}
    </fieldset>
  );
}
