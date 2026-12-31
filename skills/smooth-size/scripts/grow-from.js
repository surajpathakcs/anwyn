const EASE = "cubic-bezier(0.4, 0, 0.1, 1)";
const MELT = 80; // how long the button and the card take to become one another

/**
 * Grows `card` out of `button`, and folds it back. The card has its final size and place all along: it's moved over the
 * button, cut down to the button's size, and let out. Nothing in it is scaled, so words stay sharp and scripts that
 * measure what is inside aren't fooled.
 *
 *   const move = growFrom(button, card);
 *   dialog.showModal(); move.open();
 *   if (await move.close()) dialog.close();   // false: it was opened again meanwhile
 *
 * `duration` is the way out of the button. The way back takes three quarters of it.
 */
export function growFrom(button, card, { duration: long = 560 } = {}) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let moves = [];
  let hidden = null;

  async function play(opening) {
    // Halfway through the other way, it turns round from where it is.
    const { translate, clipPath, backgroundColor, opacity } = getComputedStyle(card);
    const modal = card.closest("dialog:modal"); // the card may be all of it, or what's in it
    const shade = modal && getComputedStyle(modal, "::backdrop").opacity;
    const parts = [...card.children].map((part) => [
      part,
      moves.length ? getComputedStyle(part).opacity : opening ? 0 : 1,
    ]);
    const now = moves.length ? { translate, clipPath, backgroundColor, opacity } : null;
    for (const move of moves) move.cancel();
    hidden?.cancel();
    moves = [];
    if (calm.matches) return true;

    const from = button.getBoundingClientRect();
    const home = card.getBoundingClientRect();
    const paper = getComputedStyle(card);
    const look = getComputedStyle(button);
    const corner = Math.min(parseFloat(look.borderTopLeftRadius) || 0, from.height / 2, from.width / 2);
    const cutX = Math.max(0, (home.width - from.width) / 2);
    const cutY = Math.max(0, (home.height - from.height) / 2);
    const x = from.left + from.width / 2 - home.left - home.width / 2;
    const y = from.top + from.height / 2 - home.top - home.height / 2;
    const rest = {
      translate: "0px 0px",
      clipPath: `inset(0px 0px round ${paper.borderTopLeftRadius})`,
      backgroundColor: paper.backgroundColor,
      opacity: 1,
    };
    const small = {
      translate: `${x}px ${y}px`,
      clipPath: `inset(${cutY}px ${cutX}px round ${corner}px)`,
      backgroundColor: look.backgroundColor,
      opacity: 0,
    };
    const duration = opening ? long : long * 0.75;
    const [start, end] = opening ? [now ?? small, rest] : [now ?? rest, small];
    const go = (name, timing) =>
      card.animate([{ [name]: start[name] }, { [name]: end[name] }], {
        duration,
        easing: EASE,
        fill: opening ? "none" : "both",
        ...timing,
      });
    moves = [
      go("translate"),
      go("clipPath"),
      // The button's colour is seen near the button only.
      go("backgroundColor", { duration: duration * 0.4, delay: opening ? 0 : duration * 0.4, easing: "ease-in-out" }),
      // The button stays solid beneath while the card comes over it, so its words don't vanish.
      go("opacity", { duration: MELT, delay: opening ? 0 : duration - MELT, easing: "linear" }),
    ];
    if (modal)
      moves.push(
        modal.animate([{ opacity: now ? shade : opening ? 0 : 1 }, { opacity: opening ? 1 : 0 }], {
          pseudoElement: "::backdrop",
          duration,
          easing: EASE,
          fill: opening ? "none" : "both",
        }),
      );
    // What's inside comes once there's room for it, and is gone before it folds.
    for (const [part, seen] of parts)
      moves.push(
        part.animate([{ opacity: seen }, { opacity: opening ? 1 : 0 }], {
          duration: duration * (opening ? 0.53 : 0.4),
          delay: opening ? duration * 0.43 : 0,
          fill: opening ? "backwards" : "both",
        }),
      );
    hidden = button.animate(
      { opacity: [0, 0] },
      opening ? { delay: MELT, duration: 1, fill: "forwards" } : { duration: duration - MELT },
    );
    const mine = moves;
    try {
      await Promise.all(mine.map((move) => move.finished));
    } catch {
      return false; // it was turned round
    }
    if (opening && moves === mine) moves = [];
    return true;
  }

  return {
    open: () => play(true),
    /** Resolves true once it's back in its button: hide it then. */
    async close() {
      const arrived = await play(false);
      if (arrived)
        // Once you have hidden it, it needs nothing of this.
        queueMicrotask(() => {
          for (const move of moves) move.cancel();
          moves = [];
        });
      return arrived;
    },
  };
}
