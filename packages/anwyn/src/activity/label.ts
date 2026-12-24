// The one label that glides from day to day, with the ring and the lit row and column names. No React.

export interface Label {
  dispose(): void;
}

const EDGE = 8;

export function createLabel(root: HTMLElement, table: HTMLElement, tip: HTMLElement, still: () => boolean): Label {
  let at: HTMLElement | null = null;
  let lit: Element[] = [];
  let open = false;

  const dayAt = (target: EventTarget | Element | null): HTMLElement | null =>
    target instanceof Element
      ? (target.closest("td")?.querySelector<HTMLElement>("[data-anwyn-day]") ??
        target.closest<HTMLElement>("td[data-anwyn-day]"))
      : null;

  const unlight = (): void => {
    at?.removeAttribute("data-anwyn-on");
    for (const name of lit) name.removeAttribute("data-anwyn-lit");
    lit = [];
  };
  const light = (day: HTMLElement): void => {
    const cell = day.closest("td");
    const row = cell?.parentElement;
    if (!cell || !(row instanceof HTMLTableRowElement)) return;
    const weeks = [...table.querySelectorAll("[data-anwyn-week]")].slice(0, cell.cellIndex);
    const month = weeks.reverse().find((week) => week.firstElementChild)?.firstElementChild;
    const weekday = root.querySelector(`[data-anwyn-row="${row.sectionRowIndex}"]`);
    lit = [month, weekday].filter((name): name is Element => Boolean(name));
    for (const name of lit) name.setAttribute("data-anwyn-lit", "");
    day.setAttribute("data-anwyn-on", "");
  };

  const place = (): void => {
    if (!at) return;
    const box = at.getBoundingClientRect();
    const width = tip.offsetWidth;
    const height = tip.offsetHeight;
    const view = document.documentElement.clientWidth || window.innerWidth;
    const x = Math.max(EDGE, Math.min(box.left + box.width / 2 - width / 2, view - width - EDGE));
    const above = box.top - height - EDGE;
    tip.style.translate = `${Math.round(x)}px ${Math.round(above < EDGE ? box.bottom + EDGE : above)}px`;
  };

  const close = (): void => {
    if (!open || at) return;
    open = false;
    if ("hidePopover" in tip) tip.hidePopover();
  };
  const hide = (): void => {
    if (!at) return;
    unlight();
    at = null;
    delete tip.dataset.anwynOn;
    document.removeEventListener("pointerdown", outside, true);
    window.removeEventListener("scroll", place, true);
    // Nothing fades when motion is off, so nothing would say it had finished.
    if (still()) close();
  };
  const show = (day: HTMLElement): void => {
    if (day === at) return;
    if (!at) {
      document.addEventListener("pointerdown", outside, true);
      window.addEventListener("scroll", place, { capture: true, passive: true });
    }
    unlight();
    at = day;
    light(day);
    tip.textContent = day.getAttribute("aria-label");
    if (!open && "showPopover" in tip) tip.showPopover();
    open = true;
    place();
    // Laid out before it is shown, so that it appears in place and glides only afterwards.
    if (!tip.dataset.anwynOn) tip.getBoundingClientRect();
    tip.dataset.anwynOn = "true";
  };
  function outside(event: Event): void {
    if (!(event.target instanceof Node) || !table.contains(event.target)) hide();
  }

  const over = (event: Event): void => {
    const day = dayAt(event.target);
    if (day) show(day);
  };
  // A finger stays with the square it first touched, so ask what is under it now.
  const slide = (event: PointerEvent): void => {
    if (event.pointerType !== "touch" || !("elementFromPoint" in document)) return;
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const day = under && table.contains(under) ? dayAt(under) : null;
    if (day) show(day);
  };
  const leave = (event: PointerEvent): void => {
    // Lifting a finger leaves too: what it chose stays until a press elsewhere.
    if (event.pointerType !== "touch") hide();
  };
  const blurred = (event: FocusEvent): void => {
    if (!(event.relatedTarget instanceof Node) || !table.contains(event.relatedTarget)) hide();
  };
  const escape = (event: KeyboardEvent): void => {
    if (event.key === "Escape") hide();
  };
  const faded = (event: TransitionEvent): void => {
    if (event.propertyName === "opacity") close();
  };

  table.addEventListener("pointerover", over);
  table.addEventListener("pointerdown", over);
  table.addEventListener("focusin", over);
  table.addEventListener("pointermove", slide);
  table.addEventListener("pointerleave", leave);
  table.addEventListener("pointercancel", hide);
  table.addEventListener("focusout", blurred);
  table.addEventListener("keydown", escape);
  tip.addEventListener("transitionend", faded);

  return {
    dispose() {
      hide();
      close();
      table.removeEventListener("pointerover", over);
      table.removeEventListener("pointerdown", over);
      table.removeEventListener("focusin", over);
      table.removeEventListener("pointermove", slide);
      table.removeEventListener("pointerleave", leave);
      table.removeEventListener("pointercancel", hide);
      table.removeEventListener("focusout", blurred);
      table.removeEventListener("keydown", escape);
      tip.removeEventListener("transitionend", faded);
    },
  };
}
