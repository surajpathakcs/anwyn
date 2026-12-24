import { useRef, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { FieldMessage } from "../internal/field-message";
import { FormValue } from "../internal/form-value";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { useNudge } from "../internal/use-nudge";
import { words } from "./labels";
import { guideOf } from "./mask";
import type { MaskedFieldProps } from "./types";
import { useMasked } from "./use-masked";

/** A text field with the shape of what's wanted in it, there to be filled in. */
export function MaskedField({
  label,
  mask,
  value,
  defaultValue,
  onValueChange,
  guide = true,
  pad,
  read,
  submit,
  type = "text",
  hint,
  error,
  labels: ownLabels,
  theme = "auto",
  name,
  required,
  id: ownId,
  className,
  style,
  ref,
  placeholder = " ",
  onPointerDown,
  onBlur,
  onScroll,
  onKeyDown,
  onCompositionEnd,
  onDragEnd,
  "aria-describedby": describedBy,
  ...rest
}: MaskedFieldProps): ReactElement {
  const madeId = useDomId("anwyn-masked");
  const id = ownId ?? madeId;
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const setInput = useMergedRefs(ref, input);
  const labels = { ...words, ...ownLabels };
  const shaping = { mask, pad, read, value, defaultValue, onValueChange, submit, required, labels };
  const masked = useMasked(input, box, shaping);
  const { cells, shape, field, refused } = masked;
  useNudge(box, error);

  const onlyDigits = cells.every((cell) => cell.kind === null || cell.kind === "digit");
  // The app's own placeholder takes the guide's place until something is typed.
  const isGuided = guide !== false && field.text === shape.text && (field.text !== "" || placeholder.trim() === "");
  const toCome = isGuided ? guideOf(cells, shape.next, guide === true ? undefined : guide) : "";

  return (
    <div className={cx("anwyn-masked", className)} style={style} data-anwyn-theme={theme}>
      <div ref={box} className="anwyn-masked-field" data-anwyn-invalid={error ? "" : undefined}>
        <input
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          inputMode={onlyDigits ? "numeric" : undefined}
          // Codes run from left to right on any page.
          dir="ltr"
          {...rest}
          ref={setInput}
          id={id}
          type={type}
          data-anwyn-field={name}
          // The label rests while the placeholder is showing, so there must always be one.
          placeholder={placeholder === "" ? " " : placeholder}
          value={field.text}
          aria-required={required ? true : undefined}
          aria-describedby={cx(describedBy, error ? `${id}-error` : hint ? `${id}-hint` : null) || undefined}
          onPointerDown={both(onPointerDown, (event) => {
            const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
            event.currentTarget.parentElement?.style.setProperty("--anwyn-masked-x", `${x}px`);
          })}
          onBlur={both(onBlur, (event) => event.currentTarget.parentElement?.style.removeProperty("--anwyn-masked-x"))}
          // The guide goes along when there's more than the field can show.
          onScroll={both(onScroll, ({ currentTarget }) => {
            currentTarget.nextElementSibling?.scrollTo({ left: currentTarget.scrollLeft, behavior: "instant" });
          })}
          onChange={field.onChange}
          onKeyDown={both(onKeyDown, field.onKeyDown)}
          onCompositionEnd={both(onCompositionEnd, field.onCompositionEnd)}
          onDragEnd={both(onDragEnd, field.onDragEnd)}
        />
        <span className="anwyn-masked-guide" aria-hidden="true" dir="ltr">
          <span>{shape.text}</span>
          {toCome}
        </span>
        <label htmlFor={id}>{label}</label>
        <span className="anwyn-masked-ring" aria-hidden="true" />
      </div>
      {name ? (
        <FormValue
          {...masked.held}
          name={name}
          form={rest.form}
          disabled={rest.disabled}
          autoComplete={rest.autoComplete}
        />
      ) : null}
      <span aria-live="polite" style={{ ...srOnly, margin: 0 }}>
        {refused ? <span key={refused.count}>{labels.refused(refused.text)}</span> : null}
      </span>
      <FieldMessage prefix="anwyn-masked" id={id} hint={hint} error={error} />
    </div>
  );
}
