import measured from "./facts.json";
import type { Slug } from "./pieces";

const pieces: Record<string, { size: number; tests: number }> = measured.pieces;
const sizes = Object.entries(pieces).sort(([, a], [, b]) => a.size - b.size);

/** A size as people read it: 6.6 kB. */
export const kB = (bytes: number): string => `${(bytes / 1000).toFixed(1)} kB`;

/** Measured by `scripts/build-facts.mjs`; nothing here is typed by hand. */
export const facts = {
  ...measured,
  allTests: Object.values(measured.tests).reduce((sum, count) => sum + count, 0),
  smallest: { slug: sizes[0][0] as Slug, size: sizes[0][1].size },
  middle: sizes[Math.floor(sizes.length / 2)][1].size,
  largest: { slug: sizes[sizes.length - 1][0] as Slug, size: sizes[sizes.length - 1][1].size },
};

export const factsOf = (slug: Slug): { size: number; tests: number } => pieces[slug];
