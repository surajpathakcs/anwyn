import type { KeyboardEvent, PointerEvent, ReactElement, ReactNode } from "react";

interface RowProps {
  id: string;
  children: ReactNode;
  moveLabel: string;
  removeLabel: string;
  lifted: boolean;
  onGrab: (event: PointerEvent<HTMLButtonElement>) => void;
  onHandleKey: (event: KeyboardEvent<HTMLButtonElement>) => void;
  onHandleBlur: () => void;
  onRemove?: () => void;
}

export function Row(props: RowProps): ReactElement {
  return (
    <li className="anwyn-sortable-row" data-key={props.id} data-anwyn-lifted={props.lifted || undefined}>
      <button
        type="button"
        className="anwyn-sortable-handle"
        aria-label={props.moveLabel}
        aria-pressed={props.lifted}
        onPointerDown={props.onGrab}
        onKeyDown={props.onHandleKey}
        onBlur={props.onHandleBlur}
      >
        <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
          <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
        </svg>
      </button>
      <div className="anwyn-sortable-item">{props.children}</div>
      {props.onRemove ? (
        <button type="button" className="anwyn-sortable-remove" aria-label={props.removeLabel} onClick={props.onRemove}>
          <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
            <path d="M7 7 17 17M17 7 7 17" />
          </svg>
        </button>
      ) : null}
    </li>
  );
}
