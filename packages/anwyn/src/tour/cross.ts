// The card changing its words: the old ones fade over the new and its height eases. No React.
const FADE = 160;
const EASE = 420;

/** Call before the words change; call what it returns once they have. */
export function crossOver(card: HTMLElement, body: HTMLElement, still: boolean): () => void {
  // Nothing to cross from before the card has been seen.
  if (getComputedStyle(card).visibility === "hidden") return () => undefined;
  const from = card.offsetHeight;
  const ghost = body.cloneNode(true) as HTMLElement;
  return () => {
    ghost.setAttribute("aria-hidden", "true");
    ghost.setAttribute("inert", "");
    ghost.classList.add("anwyn-tour-ghost");
    for (const el of ghost.querySelectorAll("[id]")) el.removeAttribute("id");
    card.append(ghost);
    const gone = (): void => ghost.remove();
    void ghost
      .animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, fill: "forwards" })
      .finished.then(gone, gone);
    body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE });
    const to = body.offsetHeight;
    if (!still && from !== to) {
      card.animate([{ height: `${from}px` }, { height: `${to}px` }], {
        duration: EASE,
        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      });
    }
  };
}
