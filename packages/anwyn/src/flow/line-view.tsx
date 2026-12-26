import { memo, type ReactElement } from "react";
import type { FlowLine } from "./types";

// Each is drawn again only when it changes itself: moving one step leaves the other lines alone.

export const LinePath = memo(function LinePath(props: { d: string; arrow: string; isActive: boolean }): ReactElement {
  return <path d={props.d} markerEnd={`url(#${props.arrow})`} data-anwyn-active={props.isActive ? "" : undefined} />;
});

interface LineMiddleProps {
  line: FlowLine;
  x: number;
  y: number;
  removeLabel: string | null;
  remove: (line: FlowLine) => void;
}

export const LineMiddle = memo(function LineMiddle({ line, x, y, removeLabel, remove }: LineMiddleProps): ReactElement {
  return (
    <span className="anwyn-flow-middle" style={{ translate: `${String(x)}px ${String(y)}px` }}>
      {line.label ? <span className="anwyn-flow-label">{line.label}</span> : null}
      {removeLabel === null ? null : (
        <button type="button" className="anwyn-flow-cut" aria-label={removeLabel} onClick={() => remove(line)}>
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="m3 3 6 6m0-6-6 6" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </span>
  );
});
