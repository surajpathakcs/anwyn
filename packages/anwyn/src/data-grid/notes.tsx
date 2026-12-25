import type { ReactElement, RefObject } from "react";
import { useBeside } from "./beside";
import type { DataGridLabels, GridOption } from "./types";

interface NoteProps {
  id: string;
  cell: string;
  scroller: RefObject<HTMLDivElement | null>;
  reason: string;
  again: string;
  onAgain: (() => void) | undefined;
}

/** Beside a cell: why something didn't go in, and another go at it. */
export function Note({ id, cell, scroller, reason, again, onAgain }: NoteProps): ReactElement {
  const panel = useBeside(scroller, cell);
  return (
    <div ref={panel} id={id} popover="manual" className="anwyn-grid-note">
      <span>{reason}</span>
      {onAgain ? (
        <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={onAgain}>
          {again}
        </button>
      ) : null}
    </div>
  );
}

interface ChoicesProps {
  id: string;
  cell: string;
  scroller: RefObject<HTMLDivElement | null>;
  label: string;
  options: readonly GridOption[];
  pick: number;
  onPick: (index: number) => void;
}

export function Choices({ id, cell, scroller, label, options, pick, onPick }: ChoicesProps): ReactElement {
  const panel = useBeside(scroller, cell);
  return (
    <div
      ref={panel}
      id={`${id}-list`}
      popover="manual"
      role="listbox"
      aria-label={label}
      className="anwyn-grid-list"
      onMouseDown={(event) => event.preventDefault()}
    >
      {options.map((option, i) => (
        <div
          key={option.value}
          ref={(el) => {
            if (i === pick && el && "scrollIntoView" in el) el.scrollIntoView({ block: "nearest" });
          }}
          id={`${id}-${i}`}
          role="option"
          aria-selected={i === pick}
          onClick={() => onPick(i)}
        >
          {option.label}
        </div>
      ))}
    </div>
  );
}

interface RefusedProps {
  say: DataGridLabels;
  count: number;
  onShow: () => void;
  onDismiss: () => void;
}

/** That some cells were refused, wherever they are. */
export function Refused({ say, count, onShow, onDismiss }: RefusedProps): ReactElement {
  return (
    <div className="anwyn-grid-said" data-refused="">
      <span>{say.refused(count)}</span>
      <button type="button" onClick={onShow}>
        {say.show}
      </button>
      <button type="button" onClick={onDismiss}>
        {say.dismiss}
      </button>
    </div>
  );
}

interface ToolsProps {
  say: DataGridLabels;
  acts: Record<"edit" | "copy" | "paste" | "clear" | "undo" | "redo", () => void>;
}

/** What the keys do, for a finger. Shown only where that's the pointer. */
export function Tools({ say, acts }: ToolsProps): ReactElement {
  return (
    <div role="toolbar" aria-label={say.tools} className="anwyn-grid-tools">
      {(["edit", "copy", "paste", "clear", "undo", "redo"] as const).map((act) => (
        // A keyboard has keys for all of them.
        <button
          key={act}
          type="button"
          tabIndex={-1}
          onMouseDown={(event) => event.preventDefault()}
          onClick={acts[act]}
        >
          {say[act]}
        </button>
      ))}
    </div>
  );
}
