import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useMergedRefs } from "../internal/ref";
import { Bar } from "./bar";
import { Menu } from "./menu";
import type { NavbarProps } from "./types";
import { useFit } from "./use-fit";
import { useHeader } from "./use-header";

/**
 * A site's header. Panels share one sheet that glides and reshapes from link to link, and where there's little room
 * it becomes a menu behind a two line button.
 */
export function Navbar({
  brand,
  items,
  end,
  label = "Main",
  as = "a",
  render,
  sticky = true,
  hideOnScroll = false,
  labels,
  theme = "auto",
  className,
  ref,
  ...rest
}: NavbarProps): ReactElement {
  const id = useDomId("anwyn-navbar");
  const header = useRef<HTMLElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(header, ref);
  useHeader(header, sentinel, hideOnScroll);
  useFit(header, end !== undefined);

  return (
    <>
      {/* Out of view once the page has moved. */}
      <div ref={sentinel} className="anwyn-navbar-sentinel" aria-hidden="true" />
      <header
        {...rest}
        ref={merged}
        className={cx("anwyn-navbar", className)}
        data-anwyn-theme={theme}
        data-anwyn-sticky={sticky ? "" : undefined}
      >
        <div className="anwyn-navbar-in">
          <div className="anwyn-navbar-row">
            <div className="anwyn-navbar-brand">{brand}</div>
            <Bar items={items} label={label} link={render ?? as} id={`${id}-bar`} />
            {end !== undefined ? <div className="anwyn-navbar-end">{end}</div> : null}
            <Menu items={items} label={label} labels={labels} link={render ?? as} id={id} />
          </div>
        </div>
      </header>
    </>
  );
}
