import { useRef, type KeyboardEvent, type ReactElement } from "react";
import { moveTo } from "../internal/tab-keys";
import { useMark } from "../internal/tab-mark";
import { useEdges } from "../internal/use-edges";
import type { CodeFile, CodeLabels } from "./types";
import type { CopyState } from "../internal/use-copy";

interface CopyProps {
  state: CopyState;
  labels: CodeLabels;
  disabled: boolean;
  onCopy: () => void;
}

/** Two sheets that become a tick. */
export function Copy({ state, labels, disabled, onCopy }: CopyProps): ReactElement {
  return (
    <button
      type="button"
      className="anwyn-code-copy"
      aria-label={labels.copy}
      title={state === "refused" ? labels.refused : undefined}
      data-anwyn-state={state}
      disabled={disabled}
      onClick={onCopy}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M6.75 5.25h5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Z" />
        <path d="M3.25 10.25v-6.5a1 1 0 0 1 1-1h5.5" />
        <path d="m3.5 8.5 3 3 6-6.75" pathLength={1} />
      </svg>
    </button>
  );
}

interface FilesProps {
  files: readonly CodeFile[];
  open: number;
  id: string;
  label: string;
  onOpen: (index: number) => void;
}

export function Files({ files, open, id, label, onOpen }: FilesProps): ReactElement {
  const list = useRef<HTMLDivElement>(null);
  useMark(list, open, files.length, "--anwyn-code");
  useEdges(list, files.length);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const to = moveTo(event.key, open, files.length, rtl);
    if (to === null) return;
    event.preventDefault();
    onOpen(to);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[to].focus({ preventScroll: true });
  };

  return (
    <div ref={list} role="tablist" aria-label={label} className="anwyn-code-files" onKeyDown={onKeyDown}>
      {files.map(({ name }, i) => (
        <button
          // Two files may have one name.
          key={i}
          type="button"
          role="tab"
          id={`${id}-file-${i}`}
          aria-selected={i === open}
          aria-controls={`${id}-panel`}
          tabIndex={i === open ? 0 : -1}
          onClick={() => onOpen(i)}
        >
          {name}
        </button>
      ))}
      <div className="anwyn-code-mark" aria-hidden="true">
        {files.map(({ name }, i) => (
          <span key={i}>{name}</span>
        ))}
      </div>
    </div>
  );
}
