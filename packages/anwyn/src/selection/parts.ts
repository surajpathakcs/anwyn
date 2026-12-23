// Splits a count such as "12 selected" into digits that can roll and words that can't. Pure.

export interface Part {
  /** Digits are named from the right, so the ones stay the ones when 9 becomes 10. */
  id: string;
  text: string;
  digit: boolean;
}

export function partsOf(text: string): Part[] {
  const total = text.match(/\p{Nd}/gu)?.length ?? 0;
  let seen = 0;
  return text.split(/(\p{Nd})/u).flatMap((piece, i): Part[] => {
    if (!piece) return [];
    // split() puts what the group caught at the odd places.
    if (i % 2) return [{ id: `digit-${total - ++seen}`, text: piece, digit: true }];
    return [{ id: `words-${total - seen}`, text: piece, digit: false }];
  });
}
