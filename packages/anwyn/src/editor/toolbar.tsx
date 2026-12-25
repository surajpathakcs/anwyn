import { useRef, useState, type KeyboardEvent, type ReactElement, type RefObject } from "react";
import { moveTo } from "../internal/tab-keys";
import { useEdges } from "../internal/use-edges";
import type { Core } from "./core";
import type { Look } from "./look";
import { kindOf, linkAt, marksOf } from "./form";
import { isMac } from "./input";
import { isCaret, spanOf } from "./model";
import { follow } from "./orders";
import { toolsFor, type Tool } from "./tools";
import type { EditorLabels } from "./types";
import { useBeside } from "./use-beside";
import { rangeOf } from "./page";
import { useDock } from "./use-dock";

/** "row" is above the text, "bubble" over what's selected, "dock" above a phone's keyboard. */
export type Stand = "row" | "bubble" | "dock";

interface ToolbarProps {
  id: string;
  core: Core;
  look: Look;
  labels: EditorLabels;
  label: string;
  stand: Stand;
  isOpen: boolean;
  isOff: boolean;
  bar: RefObject<HTMLDivElement | null>;
  text: RefObject<HTMLElement | null>;
  onLink: () => void;
}

/** Whether it's on, and whether it can do anything now. */
function stateOf({ does }: Tool, { doc, sel, style, can }: Look): { isOn?: boolean; isIdle: boolean } {
  const kind = kindOf(doc, sel);
  if (does === "link") {
    return { isOn: isCaret(sel) && linkAt(doc, sel.focus) !== null, isIdle: kind === "code" };
  }
  if ("mark" in does) return { isOn: (style?.marks ?? marksOf(doc, sel)).includes(does.mark), isIdle: kind === "code" };
  if ("kind" in does) return { isOn: kind === does.kind, isIdle: false };
  return { isIdle: !can[does.step] };
}

export function Toolbar({
  id,
  core,
  look,
  labels,
  label,
  stand,
  isOpen,
  isOff,
  bar,
  text,
  onLink,
}: ToolbarProps): ReactElement {
  const [stop, setStop] = useState("");
  const list = useRef<HTMLButtonElement[]>([]);
  const groups = toolsFor(core.rules().allow);
  const all = groups.flat();
  const at = Math.max(
    0,
    all.findIndex(({ name }) => name === stop),
  );
  const mac = isOpen && typeof navigator !== "undefined" && isMac();
  useDock(bar, stand === "dock" && isOpen);
  useEdges(bar, all.length);
  useBeside({
    panel: bar,
    text,
    isOpen: stand === "bubble" && isOpen,
    side: "top",
    boxOf: () => {
      const { from, to } = spanOf(core.look().sel);
      return text.current && rangeOf(text.current, from, to).getBoundingClientRect();
    },
    onAway: () => undefined,
  });

  const press = (tool: Tool, isPointed: boolean): void => {
    if (stateOf(tool, core.look()).isIdle) return;
    // The text keeps the focus for a mouse and a finger. Someone with keys stays here, and may press more.
    if (isPointed && document.activeElement !== text.current) core.focus();
    if (tool.does === "link") onLink();
    else follow(core, tool.does);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation(); // a dialog around it stays open
      core.focus();
      return;
    }
    const rtl = bar.current !== null && getComputedStyle(bar.current).direction === "rtl";
    const to = event.ctrlKey || event.metaKey || event.altKey ? null : moveTo(event.key, at, all.length, rtl);
    if (to === null) return;
    event.preventDefault();
    setStop(all[to].name);
    list.current[to].focus();
  };

  let index = -1;
  return (
    <div
      ref={bar}
      // In the top layer nothing covers it, and no box around it can catch it.
      popover={stand === "row" ? undefined : "manual"}
      role="toolbar"
      aria-label={labels.tools(label)}
      aria-controls={`${id}-text`}
      className="anwyn-editor-tools"
      data-anwyn-stand={stand}
      onKeyDown={onKeyDown}
      onMouseDown={(event) => event.preventDefault()}
    >
      {groups.map((group) => (
        <div key={group[0].name} className="anwyn-editor-group">
          {group.map((tool) => {
            const place = ++index;
            const { isOn, isIdle } = stateOf(tool, look);
            const name = labels[tool.name];
            const keys = tool.keys?.replace("+", mac ? "" : "+").replace("Shift", mac ? "⇧" : "Shift");
            return (
              <button
                key={tool.name}
                ref={(el) => {
                  if (el) list.current[place] = el;
                }}
                type="button"
                tabIndex={place === at ? 0 : -1}
                disabled={isOff}
                aria-label={name}
                aria-pressed={isOn}
                aria-disabled={isIdle || undefined}
                aria-keyshortcuts={tool.keys && `Control+${tool.keys} Meta+${tool.keys}`}
                aria-haspopup={tool.does === "link" ? "dialog" : undefined}
                title={keys ? `${name} (${mac ? "⌘" : "Ctrl+"}${keys})` : name}
                onFocus={() => setStop(tool.name)}
                onClick={(event) => press(tool, event.detail > 0)}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                  {tool.icon}
                </svg>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
