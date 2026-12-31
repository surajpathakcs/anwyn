import type { Slug } from "@/content/pieces";

/** The pieces that follow a page's scroll or fill it, so they can't work in a card. */
export const wholePage = [
  "approach",
  "holo-card",
  "letter",
  "liquid",
  "lit-text",
  "page-transition",
  "reading-line",
  "sideways",
  "stack",
] as const satisfies readonly Slug[];

export type WholePage = (typeof wholePage)[number];

export const needsWholePage = (slug: Slug): slug is WholePage => (wholePage as readonly Slug[]).includes(slug);
