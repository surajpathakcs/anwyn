// What a form knows of a control that isn't a native field: a select that is never shown and holds only what is chosen.
// A type="hidden" input won't do, because React passes none of its changes on.
//
// The visible control says which field it stands for with data-anwyn-field={name}. Form sends the focus there, and
// marks and describes it.
import { useRef, type ComponentProps, type ReactElement, type RefObject } from "react";
import { tell } from "./native-event";
import { useIsoLayoutEffect } from "./ref";

const keyOf = (values: readonly string[]): string => JSON.stringify(values);

export interface Held {
  ref: RefObject<HTMLSelectElement | null>;
  values: readonly string[];
  /** Takes values someone else put in the select, such as the ones a Form remembered. */
  onTake?: (values: string[]) => void;
}

interface FormValue {
  /** Call it with what the visitor asks for. The form is told once that is what the field holds. */
  ask: (values: readonly string[]) => void;
  held: Held;
}

/**
 * Tells the form of the visitor's changes, and only of theirs: not of the first value, a reset, or one the app set.
 * Call it after any effect that sets the control's validity, since the form judges the field when it's told.
 */
export function useFormValue(values: readonly string[], onTake?: Held["onTake"]): FormValue {
  const ref = useRef<HTMLSelectElement>(null);
  const key = keyOf(values);
  const last = useRef(key);
  const asked = useRef<string | null>(null);

  useIsoLayoutEffect(() => {
    if (key === last.current) return;
    last.current = key;
    const theirs = asked.current === key;
    asked.current = null;
    if (!theirs || !ref.current) return;
    tell(ref.current, "input");
    tell(ref.current, "change");
  }, [key]);

  return {
    ask: (next) => {
      asked.current = keyOf(next);
    },
    held: { ref, values, onTake },
  };
}

type FormValueProps = Held &
  Pick<ComponentProps<"select">, "name" | "form" | "disabled" | "required" | "multiple" | "onInvalid" | "autoComplete">;

/**
 * The select itself. With `multiple` it sends nothing when there are no values. Give it the `autoComplete` the app gave
 * the control: a Form goes by it to know a secret, such as a card's number, which it mustn't remember.
 */
export function FormValue({
  ref,
  values,
  onTake,
  multiple = false,
  autoComplete,
  ...rest
}: FormValueProps): ReactElement {
  return (
    <select
      {...rest}
      ref={ref}
      multiple={multiple}
      value={multiple ? values : values[0]}
      data-anwyn-value=""
      // A secret to whoever keeps what was filled in, if it couldn't be put back.
      autoComplete={onTake ? autoComplete : "off"}
      style={{ display: "none" }}
      onChange={(event) => {
        const found = Array.from(event.currentTarget.selectedOptions, (option) => option.value);
        if (keyOf(found) !== keyOf(values)) onTake?.(found);
      }}
    >
      {/* By its place: two may be the same. */}
      {values.map((value, index) => (
        <option key={index} value={value} ref={keep} />
      ))}
    </select>
  );
}

/** A reset goes back to the default, which has to be what is chosen now: the control decides what a reset does. */
function keep(option: HTMLOptionElement | null): void {
  if (option) option.defaultSelected = true;
}
