const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Where the focus goes from a message that is closing: on to what comes after it, or else back to what came before. */
export function besides(root: HTMLElement): HTMLElement | undefined {
  const all = [...root.ownerDocument.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) =>
      !root.contains(el) &&
      !el.closest("[inert]") &&
      (!("checkVisibility" in el) || el.checkVisibility({ visibilityProperty: true })),
  );
  return all.find((el) => root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) ?? all.at(-1);
}
