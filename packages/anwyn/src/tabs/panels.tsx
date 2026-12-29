import { useRef, type ReactElement } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import type { Tab } from "./types";

/** The tabs' contents. Each waits on the side its tab is on, so a panel always arrives from where you went. */
export function Panels({ tabs, chosen, id }: { tabs: readonly Tab[]; chosen: number; id: string }): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  /** As last painted, also halfway through a glide. */
  const height = useRef(0);
  const moving = useRef<Animation>(undefined);

  // Told after layout effects have run, so during one it still holds the height from before.
  useIsoLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => {
      height.current = el.offsetHeight;
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // The box glides to the new panel's height.
  useIsoLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const from = height.current;
    moving.current?.cancel();
    const to = el.offsetHeight;
    if (from && from !== to && !prefersReducedMotion())
      // What's too tall waits below the edge, rather than lying over what comes after.
      moving.current = el.animate(
        { height: [`${from}px`, `${to}px`], overflowY: ["clip", "clip"] },
        { duration: 400, easing: "cubic-bezier(0.4, 0, 0.1, 1)" },
      );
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
