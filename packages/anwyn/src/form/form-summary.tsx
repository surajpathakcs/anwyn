import { useContext, type ReactElement } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { FormContext, StepContext } from "./context";
import { Summary } from "./summary";

/**
 * The line that says what is wrong, or why it didn't send. FormButton brings its own; put this one above a button that
 * isn't a FormButton, such as a SlideButton.
 */
export function FormSummary(): ReactElement | null {
  const form = useContext(FormContext);
  const step = useContext(StepContext);
  const register = form?.register;
  useIsoLayoutEffect(() => register?.(), [register]);

  // In a step that isn't showing, the form shows the line itself.
  if (!form || step?.shown === false) return null;
  return <Summary status={form.status} labels={form.labels} items={form.items} go={form.go} />;
}
