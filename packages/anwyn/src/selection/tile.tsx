import type { MouseEvent as ReactMouseEvent, ReactElement, ReactNode, SyntheticEvent } from "react";
import { srOnly } from "../internal/sr-only";

interface TileProps {
  id: string;
  name: string;
  picked: boolean;
  onPick: (key: string, range: boolean) => void;
  children: ReactNode;
}

/** One thing to pick: a label around a real checkbox. */
export function Tile({ id, name, picked, onPick, children }: TileProps): ReactElement {
  // Not left to the label, because Firefox ignores a shift-click on one.
  const onClick = (event: ReactMouseEvent<HTMLLabelElement>): void => {
    if (event.target instanceof HTMLInputElement) return;
    event.preventDefault();
    event.currentTarget.setAttribute("data-anwyn-pointed", "");
    event.currentTarget.querySelector("input")?.focus({ preventScroll: true });
    onPick(id, event.shiftKey);
  };

  const unpoint = (event: SyntheticEvent<HTMLLabelElement>): void =>
    event.currentTarget.removeAttribute("data-anwyn-pointed");

  return (
    <label
      className="anwyn-selection-tile"
      data-key={id}
      data-anwyn-picked={picked ? "" : undefined}
      onClick={onClick}
      onKeyDown={unpoint}
      onBlur={unpoint}
    >
      <input
        type="checkbox"
        style={srOnly}
        aria-label={name}
        checked={picked}
        onChange={(event) => onPick(id, event.nativeEvent instanceof MouseEvent && event.nativeEvent.shiftKey)}
      />
      <span className="anwyn-selection-face">{children}</span>
      <svg className="anwyn-selection-tick" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
        <path d="M5 9.4 7.8 12.1 13 6.3" pathLength="1" />
      </svg>
    </label>
  );
}
