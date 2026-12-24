import { useRef, useState, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { useNudge } from "../internal/use-nudge";
import { textAreaLabels } from "./labels";
import { Message } from "./message";
import { point } from "./point";
import type { TextAreaProps } from "./types";
import { useAutosize } from "./use-autosize";
import { useCount } from "./use-count";

/** A text area that is always as tall as its words. */
export function TextArea({
  label,
  hint,
  error,
  theme = "auto",
  minRows = 3,
  maxRows = 12,
  count = false,
  labels = textAreaLabels,
  id: ownId,
  className,
  style,
  ref,
  placeholder = " ",
  "aria-describedby": describedBy,
  ...rest
}: TextAreaProps): ReactElement {
  const madeId = useDomId("anwyn-field");
  const id = ownId ?? madeId;
  const box = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const setArea = useMergedRefs(ref, area);
  const [used, setUsed] = useState(String(rest.value ?? rest.defaultValue ?? "").length);
  const max = Math.max(minRows, maxRows);
  useAutosize(area, `${minRows} ${max}`, (text) => setUsed(text.length));
  useNudge(box, error);
  const room = useCount(used, count ? rest.maxLength : undefined);

  return (
    <div className={cx("anwyn-field", className)} style={style} data-anwyn-theme={theme}>
      <div
        ref={box}
        className="anwyn-field-box anwyn-field-area"
        data-anwyn-invalid={error ? "" : undefined}
        onPointerDown={(event) => {
          point(event);
          // The strip around the words belongs to the field too.
          if (event.target !== event.currentTarget) return;
          event.preventDefault();
          area.current?.focus();
        }}
      >
        <textarea
          aria-invalid={error ? true : undefined}
          {...rest}
          ref={setArea}
          id={id}
          rows={minRows}
          style={{ "--anwyn-field-min": minRows, "--anwyn-field-max": max } as CSSProperties}
          // The label rests while the placeholder is showing, so there must always be one.
          placeholder={placeholder === "" ? " " : placeholder}
          aria-describedby={cx(describedBy, error ? `${id}-error` : hint ? `${id}-hint` : null) || undefined}
        />
        <label htmlFor={id}>{label}</label>
        <span className="anwyn-field-ring" aria-hidden="true" />
      </div>
      <div className="anwyn-field-below">
        <Message id={id} hint={hint} error={error} />
        {count && rest.maxLength !== undefined ? (
          <>
            <span
              className="anwyn-field-count"
              aria-hidden="true"
              data-anwyn-near={room.near ? "" : undefined}
              data-anwyn-full={room.left === 0 ? "" : undefined}
            >
              {labels.left(room.left)}
            </span>
            <span aria-live="polite" style={srOnly}>
              {room.said === null ? "" : labels.left(room.said)}
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}
