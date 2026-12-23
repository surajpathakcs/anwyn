import { useRef, type ReactElement, type ReactNode, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { byKey, fly, leave } from "./flight";

/** As many cards as can be in the air at once. Only the top three are seen once they have landed. */
const CARDS = 6;
const SEEN = 3;
const STAGGER = 35;

interface PileProps {
  /** The picked keys, the last one on top. */
  picked: readonly string[];
  thumbOf: (key: string) => ReactNode;
  grid: RefObject<HTMLElement | null>;
}

/** The last things picked. Each card is the copy that flew here from its tile. */
export function Pile({ picked, thumbOf, grid }: PileProps): ReactElement {
  const pile = useRef<HTMLSpanElement>(null);
  const leaving = useRef<HTMLSpanElement>(null);
  const last = useRef<{ picked: readonly string[]; cards: Map<string, HTMLElement> } | null>(null);
  const cards = picked.slice(-CARDS);

  useIsoLayoutEffect(() => {
    if (!pile.current || !leaving.current || !grid.current) return;
    const before = last.current;
    const now = byKey(pile.current);
    last.current = { picked, cards: now };
    if (!before) return;

    const tiles = byKey(grid.current);
    let flying = 0;
    for (const [key, card] of now) {
      const tile = tiles.get(key);
      if (tile && !before.picked.includes(key)) fly(tile, card, flying++ * STAGGER);
    }
    // Off the side when others stay, down with the toolbar when it was the last.
    const way = picked.length ? { translate: "-1.1em -0.7em", rotate: "-16deg" } : { translate: "0 1.6em" };
    for (const [key, card] of before.cards)
      if (!picked.includes(key) && Number(card.dataset.depth) < SEEN) leave(leaving.current, card, way);
  }, [picked, grid]);

  return (
    <span className="anwyn-selection-pile" data-side="start" aria-hidden="true">
      <span ref={pile}>
        {cards.map((key, i) => (
          <span key={key} className="anwyn-selection-card" data-key={key} data-depth={cards.length - 1 - i}>
            {thumbOf(key)}
          </span>
        ))}
      </span>
      {/* Copies of cards on their way out. Always empty to React. */}
      <span ref={leaving} />
    </span>
  );
}
