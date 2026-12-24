// How many faces a row can show in the room it has, and how close together. Pure.

/** The most of a face that the one before it may cover: what's left still tells people apart. */
const TIGHTEST = 0.5;

export interface Row {
  faces: number;
  /** Whether "+5" stands after them. */
  more: boolean;
}
export interface Fit extends Row {
  /** How far each face lies under the one before, in pixels. "+5" always keeps `overlap`, to be read. */
  tight: number;
}

/** As `row` is, or closer together, or with fewer faces and more in "+5". Alone, "+5" is all there's room for. */
export function fitRow(row: Row, room: number, face: number, overlap: number): Fit {
  /** How close these would have to be. */
  const close = ({ faces, more }: Row): number => {
    const left = room - face - (more ? face - overlap : 0);
    if (faces === 1) return left > -0.5 ? overlap : Infinity;
    return Math.max(overlap, face - left / (faces - 1));
  };
  const tight = close(row);
  if (tight <= face * TIGHTEST) return { ...row, tight };
  // One face fewer would only be a "+1" in its place.
  for (let faces = row.faces - (row.more ? 1 : 2); faces > 0; faces--) {
    const fewer = close({ faces, more: true });
    if (fewer <= face * TIGHTEST) return { faces, more: true, tight: fewer };
  }
  return { faces: 0, more: true, tight: overlap };
}

export const widthOf = ({ faces, more }: Row, face: number, overlap: number): number =>
  face + (faces - 1) * (face - overlap) + (more ? face - overlap : 0);
