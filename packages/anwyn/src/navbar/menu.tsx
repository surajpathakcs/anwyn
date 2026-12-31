import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { Linked, type LinkWith } from "../internal/linked";
import { lockScroll } from "../internal/scroll-lock";
import { focusable } from "./focusable";
import type { NavbarItem, NavbarLabels } from "./types";

interface MenuProps {
  items: readonly NavbarItem[];
  label: string;
  labels: NavbarLabels;
  link: LinkWith;
  id: string;
}

/** How far the screen goes below the bar, or the box that clips it, such as a framed preview. */
function room(header: HTMLElement): number {
  let bottom = window.innerHeight;
  for (let at = header.parentElement; at && at !== document.body; at = at.parentElement) {
    if (at !== document.documentElement && getComputedStyle(at).overflowY !== "visible")
      bottom = Math.min(bottom, at.getBoundingClientRect().bottom);
  }
  return Math.max(0, bottom - header.getBoundingClientRect().bottom);
}

/** The narrow form: a two line button and the menu that unfolds beneath the bar. */
export function Menu({ items, label, labels, link, id }: MenuProps): ReactElement {
  const [open, setOpen] = useState(false);
  const [unfolded, setUnfolded] = useState<string | null>(null);
  // A panel is only rendered once asked for, so its content isn't on the page twice for nothing.
  const [seen, setSeen] = useState<readonly string[]>([]);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const header = toggle.current?.closest("header");
    if (!open || !header) return;
    const unlock = lockScroll();
    const shut = (): void => {
      setOpen(false);
      toggle.current?.focus({ preventScroll: true });
    };
    const key = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") shut();
      if (event.key !== "Tab") return;
      const all = focusable(header);
      const at = all.indexOf(document.activeElement as HTMLElement);
      const past = event.shiftKey ? at <= 0 : at === -1 || at === all.length - 1;
      if (!past) return;
      event.preventDefault();
      all.at(event.shiftKey ? -1 : 0)?.focus();
    };
    const watch = new ResizeObserver(() => {
      if (toggle.current && getComputedStyle(toggle.current).display === "none") setOpen(false);
      else menu.current?.style.setProperty("--anwyn-navbar-room", `${room(header)}px`);
    });
    menu.current?.style.setProperty("--anwyn-navbar-room", `${room(header)}px`);
    watch.observe(header);
    // The row can come back with no change to the header's size.
    if (toggle.current) watch.observe(toggle.current);
    header.setAttribute("data-anwyn-menu", "");
    document.addEventListener("keydown", key);
    return () => {
      unlock();
      watch.disconnect();
      header.removeAttribute("data-anwyn-menu");
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const unfold = (itemId: string): void => {
    setSeen((was) => (was.includes(itemId) ? was : [...was, itemId]));
    setUnfolded((was) => (was === itemId ? null : itemId));
  };

  return (
    <>
      <button
        ref={toggle}
        type="button"
        className="anwyn-navbar-toggle"
        aria-label={open ? labels.close : labels.open}
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        onClick={() => setOpen(!open)}
      >
        <span />
        <span />
      </button>
      <div
        ref={menu}
        className="anwyn-navbar-menu"
        id={`${id}-menu`}
        inert={!open}
        onClick={(event) => {
          if ((event.target as Element).closest("a[href]")) setOpen(false);
        }}
      >
        <nav aria-label={label}>
          <ul role="list">
            {items.map((item, i) => (
              <li key={item.id} style={{ "--anwyn-navbar-i": i } as CSSProperties}>
                {item.panel !== undefined ? (
                  <>
                    <button
                      type="button"
                      className="anwyn-navbar-big"
                      aria-current={item.current ? "true" : undefined}
                      aria-expanded={unfolded === item.id}
                      aria-controls={`${id}-fold-${i}`}
                      onClick={() => unfold(item.id)}
                    >
                      {item.label}
                      <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                        <path d="m3 4.5 3 3 3-3" />
                      </svg>
                    </button>
                    <div className="anwyn-navbar-fold" id={`${id}-fold-${i}`} inert={unfolded !== item.id}>
                      <div>{seen.includes(item.id) ? <div>{item.panel}</div> : null}</div>
                    </div>
                  </>
                ) : item.href !== undefined ? (
                  <Linked
                    with={link}
                    className="anwyn-navbar-big"
                    href={item.href}
                    aria-current={item.current ? "page" : undefined}
                  >
                    {item.label}
                  </Linked>
                ) : (
                  <button type="button" className="anwyn-navbar-big" aria-current={item.current ? "true" : undefined}>
                    {item.label}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
