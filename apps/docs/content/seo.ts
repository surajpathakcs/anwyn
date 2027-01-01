// What search engines and AI assistants are told about the pages.
import type { Metadata } from "next";
import { pieces, type Slug } from "./pieces";
import { sections } from "./sections";

export const SITE = "https://anwyn.surajpathak.com";

/** A component's title in search results, its one true address, and the same page as plain text. */
export function metadataOf(slug: Slug): Metadata {
  const piece = pieces.find((each) => each.slug === slug);
  if (!piece) throw new Error(`No piece called "${slug}" in content/pieces.ts`);
  return {
    title: `${piece.name} for React`,
    description: piece.blurb,
    alternates: { canonical: `/${slug}`, types: { "text/markdown": `/${slug}.md` } },
  };
}

/** Every page meant to be found. The templates' demos and the frames aren't. */
export const addresses: readonly string[] = [
  "/",
  "/start",
  "/components",
  "/sections",
  "/templates",
  "/composer",
  "/starter",
  "/account",
  "/dashboard",
  "/connect",
  "/quality",
  "/skills",
  ...pieces.map(({ slug }) => `/${slug}`),
  ...sections.map(({ slug }) => `/sections/${slug}`),
];
