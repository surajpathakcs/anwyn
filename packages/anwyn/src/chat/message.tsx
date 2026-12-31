import { memo, useState, type ReactElement } from "react";
import { srOnly } from "../internal/sr-only";
import { Stream } from "./stream";
import type { ChatLabels, ChatMessage } from "./types";

export interface MessageProps {
  message: ChatMessage;
  labels: Required<ChatLabels>;
  fresh: boolean;
  onRetry: ((id: string) => void) | undefined;
}

export const Message = memo(function Message({ message, labels, fresh, onRetry }: MessageProps): ReactElement {
  const { id, from, content, status } = message;
  const moving = status === "waiting" || status === "streaming";
  // Once it has streamed it stays as words, so finishing changes nothing on screen.
  const [live, setLive] = useState(moving);
  if (moving && !live) setLive(true);
  const text = status === "waiting" ? "" : typeof content === "string" ? content : null;
  return (
    <div className="anwyn-chat-message" data-from={from} data-id={id} data-anwyn-fresh={fresh ? "" : undefined}>
      <span style={srOnly}>{labels[from]}: </span>
      <div className="anwyn-chat-body">
        {live && text !== null ? (
          <Stream
            text={text}
            done={!moving}
            wait={
              <span className="anwyn-chat-dots" role="img" aria-label={labels.waiting}>
                <i />
                <i />
                <i />
              </span>
            }
          />
        ) : (
          content
        )}
      </div>
      {status === "failed" && (
        <div className="anwyn-chat-failed">
          <span>{labels.failed}</span>
          {onRetry && (
            <button
              type="button"
              onClick={(event) => {
                // The button is about to go: keep the keyboard in the conversation.
                event.currentTarget.closest<HTMLElement>(".anwyn-chat-scroller")?.focus({ preventScroll: true });
                onRetry(id);
              }}
            >
              {labels.retry}
            </button>
          )}
        </div>
      )}
    </div>
  );
});
