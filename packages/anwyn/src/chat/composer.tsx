import { useState, type CSSProperties, type KeyboardEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import type { ComposerProps } from "./types";
import { useGrow } from "./use-grow";

/** The field a message is written in: grows with the text, Enter sends, and the button can stop. */
export function Composer({
  value,
  defaultValue = "",
  onValueChange,
  onSend,
  busy = false,
  onStop,
  placeholder,
  label,
  actions,
  maxRows = 8,
  suggestions,
  sendLabel = "Send",
  stopLabel = "Stop",
  theme = "auto",
  className,
  style,
  ...rest
}: ComposerProps): ReactElement {
  const [own, setOwn] = useState(defaultValue);
  const text = value ?? own;
  const field = useGrow(text);
  const empty = text.trim() === "";
  const rows = Number.isFinite(maxRows) ? Math.max(1, Math.round(maxRows)) : 8;

  const change = (next: string): void => {
    setOwn(next);
    onValueChange?.(next);
  };
  const send = (): void => {
    if (busy || empty) return;
    onSend(text.trim());
    change("");
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key !== "Enter" || event.shiftKey) return;
    // 229 is Safari's way of saying the Enter belongs to the input method.
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- no other way to tell there
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    event.preventDefault();
    send();
  };

  return (
    <div
      {...rest}
      className={cx("anwyn-chat-composer", className)}
      style={{ "--anwyn-chat-rows": rows, ...style } as CSSProperties}
      data-anwyn-theme={theme}
    >
      {suggestions !== undefined && suggestions.length > 0 && (
        <div className="anwyn-chat-suggestions">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={busy}
              onClick={() => {
                onSend(suggestion);
                field.current?.focus();
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
      <div className="anwyn-chat-box">
        <textarea
          ref={field}
          rows={1}
          value={text}
          aria-label={label}
          placeholder={placeholder}
          onChange={(event) => {
            change(event.target.value);
          }}
          onKeyDown={onKeyDown}
        />
        <div className="anwyn-chat-bar">
          <div className="anwyn-chat-actions">{actions}</div>
          <button
            type="button"
            className="anwyn-chat-send"
            data-busy={busy ? "" : undefined}
            aria-label={busy ? stopLabel : sendLabel}
            aria-disabled={!busy && empty}
            onClick={() => {
              if (busy) onStop?.();
              else send();
              field.current?.focus();
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 19V5M6 11l6-6 6 6" />
              <rect x="7" y="7" width="10" height="10" rx="2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
