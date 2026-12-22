import { useRef, type ReactElement } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import type { Tab } from "./types";

/** The tabs' contents. Each waits on the side its tab is on, so a panel always arrives from where you went. */
export function Panels({ tabs, chosen, id }: { tabs: readonly Tab[]; chosen: number; id: string }): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const height = useRef(0);

  // The box glides to the new panel's height.
  useIsoLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const from = height.current;
    const to = el.offsetHeight;
    if (from && from !== to && !prefersReducedMotion())
      el.animate({ height: [`${from}px`, `${to}px`] }, { duration: 460, easing: "cubic-bezier(0.3, 0.9, 0.2, 1)" });
    return () => {
      height.current = el.offsetHeight;
    };
  }, [chosen]);

  return (
    <div ref={box} className="anwyn-tabs-panels">
      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          tabIndex={i === chosen ? 0 : -1}
          inert={i !== chosen}
          data-side={i === chosen ? undefined : i < chosen ? "before" : "after"}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
