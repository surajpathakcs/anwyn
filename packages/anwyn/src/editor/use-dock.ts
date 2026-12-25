// Holds the tools above a phone's keyboard while the text is being written.
import type { RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

export function useDock(bar: RefObject<HTMLElement | null>, isOn: boolean): void {
  useIsoLayoutEffect(() => {
    const [el, view] = [bar.current, window.visualViewport];
    if (!isOn || !el) return;
    el.showPopover();
    const lay = (): void => {
      const [left, bottom] = [view?.offsetLeft ?? 0, view ? view.offsetTop + view.height : window.innerHeight];
      el.style.width = `${view?.width ?? window.innerWidth}px`;
      el.style.translate = `${left}px ${bottom - el.offsetHeight}px`;
    };
    lay();
    view?.addEventListener("resize", lay);
    view?.addEventListener("scroll", lay);
    return () => {
      view?.removeEventListener("resize", lay);
      view?.removeEventListener("scroll", lay);
      el.style.width = el.style.translate = "";
      if (el.matches(":popover-open")) el.hidePopover();
    };
  }, [bar, isOn]);
}
