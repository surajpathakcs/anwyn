// Where each card of a hand sits when it's fanned. Distances are in em, angles in degrees.

/**
 * The fan keeps the same overall width and curve however many cards are in it: six cards sit
 * 15em apart, more sit closer together.
 */
export function fanStep(n: number) {
  return n > 1 ? Math.min(15, 75 / (n - 1)) : 15;
}

/**
 * Where card i sits in the fan. Each card lies over the ones to its left and under the ones to
 * its right, and keeps that order: a hovered card doesn't jump to the top. Instead the cards
 * over it (to its right) slide clear, bunching up a little, and the ones under it shift aside
 * a touch, so it rises into open space without passing through anything. While a card comes
 * back from being held, the ones either side slide clear of where it will land.
 */
export function fanPlace(i: number, n: number, step: number, hovered: number | null, parting: number | null) {
  const o = i - (n - 1) / 2;
  const u = (o * step) / 15;
  let x = o * step;
  let y = u * u * 0.7;
  let rot = u * 5;
  let s = 1;
  if (parting !== null) {
    if (i !== parting) x += Math.sign(i - parting) * 11.5;
  } else if (hovered !== null && i === hovered) {
    y -= 3.5;
    rot = 0;
    s = 1.05;
  } else if (hovered !== null && i > hovered) {
    const next = (hovered + 1 - (n - 1) / 2) * step; // where the card just over it sits
    x = next + 12 + (x - next) * 0.75;
  } else if (hovered !== null) {
    x -= 2;
  }
  return { x, y, rot, s, u };
}
