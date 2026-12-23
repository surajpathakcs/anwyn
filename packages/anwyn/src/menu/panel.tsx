// One level of a menu: its rows and the highlight that glides between them.
import { useRef, type PointerEvent, type ReactElement, type Ref } from "react";
import { cx } from "../internal/cx";
import { useHighlight } from "../internal/highlight";
import type { Theme } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { isAction } from "./keys";
import type { MenuItem } from "./types";

export const rowId = (base: string, level: number, index: number): string => `${base}-${level}-${index}`;

interface PanelProps {
  ref?: Ref<HTMLDivElement>;
  base: string;
  level: number;
  items: MenuItem[];
  active: number | null;
  /** The row whose submenu is out. */
  out: number | null;
  label: string;
  /** Set on a submenu that lies over its parent, which then needs a way back. */
  back?: string;
  covered?: boolean;
  theme: Theme;
  className?: string;
  onMove: (level: number, index: number, event: PointerEvent) => void;
  onChoose: (level: number, index: number) => void;
  onBack: () => void;
}

export function Panel(props: PanelProps): ReactElement {
  const { ref: given, base, level, items, active, out, label, back, covered, theme, className } = props;
  const { onMove, onChoose, onBack } = props;
  const list = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(list, given);
  useHighlight(list, active === null ? undefined : rowId(base, level, active), `${level}:${items.length}`);
  const boxes = items.some((item) => isAction(item) && item.checked !== undefined);
  const icons = items.some((item) => isAction(item) && item.icon !== undefined);
  const chosen = active === null ? undefined : items[active];

  return (
    <div
      ref={ref}
      id={`${base}-${level}`}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      popover="manual"
      className={cx("anwyn-menu", className)}
      data-anwyn-theme={theme}
      data-level={level}
      data-covered={covered ? "" : undefined}
      data-none={active === null ? "" : undefined}
      data-danger={chosen && isAction(chosen) && chosen.danger ? "" : undefined}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="anwyn-menu-mark" aria-hidden="true" />
      {back !== undefined ? (
        <button type="button" role="menuitem" className="anwyn-menu-row anwyn-menu-back" onClick={onBack}>
          <span className="anwyn-menu-chevron" aria-hidden="true" />
          <span className="anwyn-menu-label">{back}</span>
        </button>
      ) : null}
      {items.map((item, i) => {
        if (item.type === "separator") return <div key={i} role="separator" className="anwyn-menu-rule" />;
        if (item.type === "heading") {
          return (
            <div key={i} role="presentation" className="anwyn-menu-heading">
              {item.label}
            </div>
          );
        }
        const Row = item.href && !item.disabled ? "a" : "div";
        return (
          <Row
            key={item.id}
            id={rowId(base, level, i)}
            href={Row === "a" ? item.href : undefined}
            role={item.checked === undefined ? "menuitem" : "menuitemcheckbox"}
            aria-checked={item.checked}
            aria-disabled={item.disabled ? true : undefined}
            aria-haspopup={item.items ? "menu" : undefined}
            aria-expanded={item.items ? out === i : undefined}
            tabIndex={-1}
            className="anwyn-menu-row"
            data-index={i}
            data-level={level}
            data-active={active === i ? "" : undefined}
            data-danger={item.danger ? "" : undefined}
            onPointerMove={(event: PointerEvent) => onMove(level, i, event)}
            onClick={() => onChoose(level, i)}
          >
            {boxes ? <span className="anwyn-menu-tick" aria-hidden="true" /> : null}
            {icons ? (
              <span className="anwyn-menu-icon" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            <span className="anwyn-menu-label">{item.label}</span>
            {item.shortcut ? <kbd className="anwyn-menu-keys">{item.shortcut}</kbd> : null}
            {item.items ? <span className="anwyn-menu-chevron" aria-hidden="true" /> : null}
          </Row>
        );
      })}
    </div>
  );
}
