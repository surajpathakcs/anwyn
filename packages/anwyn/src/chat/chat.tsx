import { useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { srOnly } from "../internal/sr-only";
import { Message } from "./message";
import type { ChatLabels, ChatProps } from "./types";
import { useAnnounce } from "./use-announce";
import { useFollow } from "./use-follow";

const words: Required<ChatLabels> = {
  me: "You",
  them: "Reply",
  waiting: "Writing",
  failed: "Not sent.",
  retry: "Try again",
  toEnd: "To the end",
};

/** A conversation that follows its end, and streams answers in word by word. */
export function Chat({
  messages,
  onRetry,
  empty,
  label,
  labels,
  theme = "auto",
  className,
  ...rest
}: ChatProps): ReactElement {
  const all = { ...words, ...labels };
  const { scroller, content, away, toEnd } = useFollow(messages);
  const said = useAnnounce(messages, all, content);
  // Messages that were there from the start do not arrive.
  const [first] = useState(() => new Set(messages.map((m) => m.id)));

  return (
    <div {...rest} className={cx("anwyn-chat", className)} data-anwyn-theme={theme}>
      {/* Silent itself: streaming text would be read word by word. The region below speaks. */}
      <div ref={scroller} className="anwyn-chat-scroller" role="log" aria-live="off" aria-label={label} tabIndex={0}>
        <div ref={content} className="anwyn-chat-list">
          {messages.length === 0 && <div className="anwyn-chat-empty">{empty}</div>}
          {messages.map((message) => (
            <Message key={message.id} message={message} labels={all} fresh={!first.has(message.id)} onRetry={onRetry} />
          ))}
        </div>
      </div>
      {away && (
        <button type="button" className="anwyn-chat-end" aria-label={all.toEnd} onClick={toEnd}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 5v14M6 13l6 6 6-6" />
          </svg>
        </button>
      )}
      <div style={srOnly} aria-live="polite">
        {said.map((item) => (
          <p key={item.key}>{item.text}</p>
        ))}
      </div>
    </div>
  );
}
