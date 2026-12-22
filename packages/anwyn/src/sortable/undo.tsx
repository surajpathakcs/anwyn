import type { CSSProperties, ReactElement } from "react";
import { UNDO_TIME } from "./use-undo";

interface UndoProps {
  message: string | null;
  action: string;
  onUndo: () => void;
  /** False while it's pointed at or focused: the time to decide stands still. */
  onWait: (on: boolean) => void;
}

/** What was removed, and a button to bring it back with a ring that runs down. */
export function Undo({ message, action, onUndo, onWait }: UndoProps): ReactElement {
  return (
    <div className="anwyn-sortable-undo" role="status">
      {message === null ? null : (
        <div
          key={message}
          style={{ "--time": `${UNDO_TIME}ms` } as CSSProperties}
          onPointerEnter={() => onWait(false)}
          onPointerLeave={() => onWait(true)}
          onFocus={() => onWait(false)}
          onBlur={() => onWait(true)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <circle cx="10" cy="10" r="7.5" pathLength="1" />
          </svg>
          <span>{message}</span>
          <button type="button" onClick={onUndo}>
            {action}
          </button>
        </div>
      )}
    </div>
  );
}
