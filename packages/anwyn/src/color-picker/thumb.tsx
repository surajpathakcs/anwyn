import type { KeyboardEvent, ReactElement } from "react";

interface ThumbProps {
  label: string;
  /** 0 to `max`, in whole steps. */
  value: number;
  max: number;
  /** What a screen reader reads for it. */
  text: string;
  disabled: boolean;
  upright?: boolean;
  /** Tab stops here. The square has two of these and one stop. */
  stops?: boolean;
  onMove: (value: number) => void;
  onEnd: () => void;
  /** Returns whether it has dealt with the key. */
  onKey: (event: KeyboardEvent<HTMLInputElement>) => boolean;
}

/** One slider of a thumb. A real one, which a phone's screen reader can swipe up and down; nobody sees it. */
export function Thumb(props: ThumbProps): ReactElement {
  const { label, value, max, text, disabled, upright = false, stops = true, onMove, onEnd, onKey } = props;
  return (
    <input
      type="range"
      className="anwyn-color-slider"
      aria-label={label}
      aria-valuetext={text}
      aria-orientation={upright ? "vertical" : undefined}
      min={0}
      max={max}
      step={1}
      value={value}
      disabled={disabled}
      tabIndex={stops ? 0 : -1}
      onChange={(event) => {
        onMove(event.currentTarget.valueAsNumber);
        onEnd();
      }}
      onKeyDown={(event) => {
        event.currentTarget.removeAttribute("data-anwyn-pointed");
        if (event.altKey || event.ctrlKey || event.metaKey || !onKey(event)) return;
        event.preventDefault();
        event.stopPropagation();
      }}
      onKeyUp={onEnd}
      onBlur={(event) => {
        event.currentTarget.removeAttribute("data-anwyn-pointed");
        onEnd();
      }}
    />
  );
}
