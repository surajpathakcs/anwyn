const SELECTOR =
  'a[href], button:not(:disabled), input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])';

/** What Tab can reach inside `root`, in order. */
export const focusable = (root: Element): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(SELECTOR)].filter(
    (el) => !el.closest("[inert]") && (!("checkVisibility" in el) || el.checkVisibility({ visibilityProperty: true })),
  );
