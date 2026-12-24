import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** What is wrong, by field name. A name with nothing against it is fine. */
export type Errors = Readonly<Record<string, string | undefined>>;

export type FormStatus = "idle" | "sending" | "sent" | "failed";

export interface FormState {
  /** The errors now being shown, by field name. Give them to fields that show their own. */
  errors: Errors;
  /** Where the sending has got to. */
  status: FormStatus;
}

export interface FormLabels {
  /** On the button while it sends. */
  sending: string;
  /** On the button once it has sent. */
  sent: string;
  /** On the button after a send that failed. */
  again: string;
  /** Above the button when `onSubmit` rejects. */
  failed: string;
  /** Above the button when fields are wrong, before the list of them. */
  look: (count: number) => string;
  /** The button to the step before. */
  back: string;
  /** The button to the step after. */
  next: string;
  /** Which step this is. */
  step: (step: number, total: number) => string;
}

/** Everything a `<form>` takes, apart from `onSubmit` and `children`. `className`, `style` and `ref` go to it. */
export interface FormProps extends Omit<ComponentPropsWithRef<"form">, "onSubmit" | "children"> {
  /**
   * Sends it. Return errors from your server, by field name, or nothing when it's sent. If the promise rejects,
   * `labels.failed` is shown.
   */
  // eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- returning nothing means it was sent
  onSubmit: (data: FormData) => Promise<Errors | void> | Errors | void;
  /** Your own rules, on top of the browser's. */
  check?: (data: FormData) => Errors;
  /** Fields, ours or anyone's. A function is given the errors and the status. */
  children: ReactNode | ((state: FormState) => ReactNode);
  /** Takes the form's place once it's sent. */
  sent?: ReactNode;
  /**
   * Keeps what's typed in sessionStorage under this name until it's sent. Never passwords, files, hidden fields or
   * fields with `autocomplete="off"` or `cc-*`.
   */
  remember?: string;
  /** Every word the form says for itself. English by default. */
  labels?: Partial<FormLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

/** A submit button that follows the form's status. `children` are its words at rest. */
export type FormButtonProps = ComponentPropsWithRef<"button">;

export interface FormStepProps extends ComponentPropsWithRef<"fieldset"> {
  /** The step's name, shown above its fields. */
  title: string;
}
