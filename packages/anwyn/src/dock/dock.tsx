import { useEffect, useRef, type CSSProperties, type ElementType, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { Linked } from "../internal/linked";
import { clamp } from "../internal/math";
import { useMergedRefs } from "../internal/ref";
import { createDock } from "./engine";
import { Glass } from "./glass";
import type { DockProps } from "./types";

/** A row of icons on glass. They swell towards the mouse, and one name travels along them. */
export function Dock({
  items,
  label,
  as = "a",
  render,
  magnify = 1.6,
  reach = 2.5,
  side = "bottom",
  theme = "auto",
  className,
  ref,
  ...rest
}: DockProps): ReactElement {
  const nav = useRef<HTMLElement>(null);
  const merged = useMergedRefs(ref, nav);
  const most = Number.isFinite(magnify) ? clamp(magnify, 1, 3) : 1.6;
  const far = Number.isFinite(reach) ? clamp(reach, 1, 6) : 2.5;
  // The engine holds on to the elements, so it starts again when they change.
  const ids = items.map((item) => item.id).join("\n");

  useEffect(() => {
    if (nav.current) return createDock({ nav: nav.current, side, magnify: most, reach: far });
  }, [ids, side, most, far]);

  return (
    <nav
      {...rest}
      ref={merged}
      aria-label={label}
      className={cx("anwyn-dock", className)}
      data-anwyn-theme={theme}
      data-anwyn-side={side}
      style={{ "--anwyn-dock-most": most, ...rest.style } as CSSProperties}
    >
      <Glass upright={side !== "bottom"} />
      <ul role="list" className="anwyn-dock-list">
        {items.map((item) => {
          const link = item.href !== undefined;
          const Root: ElementType = link ? Linked : "button";
          const count =
            item.badge !== undefined && item.badge > 0 ? (item.badge > 99 ? "99+" : String(item.badge)) : "";
          return (
            <li key={item.id} className="anwyn-dock-item" data-anwyn-apart={item.apart ? "" : undefined}>
              <Root
                {...(link ? { with: render ?? as, href: item.href } : { type: "button" })}
                className="anwyn-dock-hit"
                aria-label={count ? `${item.label}, ${count} new` : item.label}
                aria-current={item.current ? (link ? "page" : "true") : undefined}
                data-anwyn-label={item.label}
                onClick={item.onSelect}
              >
                <span
                  className="anwyn-dock-face"
                  aria-hidden="true"
                  data-anwyn-tinted={item.tint ? "" : undefined}
                  style={item.tint ? ({ "--anwyn-dock-tint": item.tint } as CSSProperties) : undefined}
                >
                  {item.icon}
                </span>
                {count ? (
                  <span className="anwyn-dock-badge" aria-hidden="true">
                    {count}
                  </span>
                ) : null}
              </Root>
              {item.current ? <span className="anwyn-dock-dot" aria-hidden="true" /> : null}
            </li>
          );
        })}
      </ul>
      <span className="anwyn-dock-label" aria-hidden="true">
        <span />
      </span>
    </nav>
  );
}
