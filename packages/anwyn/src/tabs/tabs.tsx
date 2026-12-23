import { useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { moveTo } from "../internal/tab-keys";
import { useMark } from "../internal/tab-mark";
import { useEdges } from "../internal/use-edges";
import { Panels } from "./panels";
import type { TabsProps } from "./types";

/**
 * Tabs whose mark stretches as it travels, turning each word's ink exactly where it passes. What they show arrives from
 * the side you went to.
 */
export function Tabs({
  tabs,
  label,
  value,
  defaultValue,
  onValueChange,
  mark = "pill",
  theme = "auto",
  className,
  ...rest
}: TabsProps): ReactElement {
  const id = useDomId("anwyn-tabs");
  const list = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const chosen = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === (value ?? own)),
  );
  const hasPanels = tabs.some((tab) => tab.content !== undefined);
  useMark(list, chosen, tabs.length, "--anwyn-tabs");
  useEdges(list, tabs.length);

  const choose = (index: number): void => {
    const next = tabs[index];
    if (index === chosen) return;
    setOwn(next.id);
    onValueChange?.(next.id);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const to = moveTo(event.key, chosen, tabs.length, rtl);
    if (to === null) return;
    event.preventDefault();
    choose(to);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[to].focus({ preventScroll: true });
  };

  return (
    <div {...rest} className={cx("anwyn-tabs", className)} data-anwyn-theme={theme} data-anwyn-mark={mark}>
      <div ref={list} role="tablist" aria-label={label} className="anwyn-tabs-list" onKeyDown={onKeyDown}>
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === chosen}
            aria-controls={hasPanels ? `${id}-panel-${i}` : undefined}
            tabIndex={i === chosen ? 0 : -1}
            onClick={() => choose(i)}
          >
            {tab.label}
          </button>
        ))}
        {/* The same words in the chosen ink, seen only through the mark. */}
        <div className="anwyn-tabs-mark" aria-hidden="true">
          {tabs.map((tab) => (
            <span key={tab.id}>{tab.label}</span>
          ))}
        </div>
      </div>
      {hasPanels ? <Panels tabs={tabs} chosen={chosen} id={id} /> : null}
    </div>
  );
}
