import { useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { useNudge } from "../internal/use-nudge";
import { canUndo, signed } from "./content";
import { FormValue } from "./form-value";
import { signatureLabels } from "./labels";
import { Message } from "./message";
import { PadView } from "./pad-view";
import { Tools } from "./tools";
import type { SignatureProps } from "./types";
import { useSignature } from "./use-signature";

/** A place to sign, in ink that is thin when the hand is quick and swells when it is slow. */
export function Signature({
  label,
  name,
  required = false,
  disabled = false,
  onChange,
  typed = true,
  weight = 1,
  error,
  labels: ownLabels,
  theme = "auto",
  handle,
  className,
  ref,
  ...rest
}: SignatureProps): ReactElement {
  const labels = { ...signatureLabels, ...ownLabels };
  const id = useDomId("anwyn-signature");
  const root = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(ref, root);
  const bed = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const pad = useSignature(root, { onChange, disabled, handle }, labels);
  const { content, leaving } = pad;

  const [asked, setAsked] = useState(false);
  const done = signed(content);
  const missing = required && !done ? labels.required : "";
  const wrong = error ?? (asked && missing ? missing : null);
  useNudge(bed, wrong);

  const tools = done || canUndo(content);
  const undo = (): void => {
    const held = bed.current?.contains(document.activeElement);
    // The tools are about to go: the pad takes the focus they had.
    if (held && !content.typing && content.strokes.length === 1 && !content.kept) bed.current?.focus();
    pad.undo();
  };

  return (
    <div
      tabIndex={-1}
      {...rest}
      ref={setRoot}
      className={cx("anwyn-signature", className)}
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={wrong ? `${id}-error` : undefined}
      data-anwyn-theme={theme}
      data-anwyn-field={content.typing ? undefined : name}
      data-anwyn-state={done ? "signed" : "empty"}
      data-anwyn-disabled={disabled ? "" : undefined}
    >
      <div id={`${id}-label`} className="anwyn-signature-label">
        {label}
      </div>
      <div ref={bed} className="anwyn-signature-bed" tabIndex={-1} data-anwyn-invalid={wrong ? "" : undefined}>
        <svg className="anwyn-signature-rule" viewBox="0 0 500 200" aria-hidden="true">
          <path d="M28 144H472M30 122l10 10M40 122l-10 10" />
        </svg>
        {content.typing ? (
          <input
            ref={field}
            className="anwyn-signature-typed"
            data-anwyn-field={name}
            value={content.name}
            aria-label={labels.typed}
            aria-invalid={wrong ? true : undefined}
            aria-describedby={wrong ? `${id}-error` : undefined}
            placeholder={labels.typed}
            autoComplete="name"
            spellCheck={false}
            disabled={disabled}
            onChange={(event) => pad.write(event.currentTarget.value)}
          />
        ) : (
          <>
            <PadView
              name={done ? labels.signed(content.strokes.length) : labels.empty}
              strokes={content.strokes}
              leaving={leaving}
              weight={weight}
              disabled={disabled}
              done={pad.add}
            />
            {done ? null : (
              <span className="anwyn-signature-hint" aria-hidden="true">
                {labels.hint}
              </span>
            )}
          </>
        )}
        {tools ? (
          <Tools
            labels={labels}
            canUndo={canUndo(content)}
            canClear={done}
            disabled={disabled}
            onUndo={undo}
            onClear={pad.clear}
          />
        ) : null}
      </div>
      <div className="anwyn-signature-below">
        <Message id={`${id}-error`} error={wrong} />
        {typed ? (
          <button ref={toggle} type="button" className="anwyn-signature-swap" disabled={disabled} onClick={pad.swap}>
            {content.typing ? labels.draw : labels.type}
          </button>
        ) : null}
      </div>
      <div aria-live="polite" style={srOnly}>
        {pad.said}
      </div>
      <FormValue
        {...pad.held}
        name={name}
        disabled={disabled}
        missing={missing}
        onInvalid={() => {
          setAsked(true);
          (field.current ?? toggle.current ?? bed.current)?.focus();
        }}
        onReset={() => {
          setAsked(false);
          pad.wipe();
        }}
      />
    </div>
  );
}
