import { groups, pieceOf } from "@/content/groups";
import { families, sections } from "@/content/sections";
import { templates } from "@/content/templates";

export interface Entry {
  href: string;
  name: string;
}

/** Entries that open and close together. */
export interface Fold {
  id: string;
  name: string;
  entries: readonly Entry[];
  folds?: readonly Fold[];
}

export const guides: readonly Entry[] = [
  { href: "/start", name: "Get started" },
  { href: "/skills", name: "AI skills" },
  { href: "/connect", name: "Connect it" },
  { href: "/quality", name: "How it's checked" },
];

/** What the library has, from small to big. All three open the same way. */
export const parts: readonly Fold[] = [
  {
    id: "components",
    name: "Components",
    entries: [{ href: "/components", name: "All components" }],
    folds: groups.map(({ slug, name, pieces }) => ({
      id: `components-${slug}`,
      name,
      entries: pieces.map((piece) => ({ href: `/${piece}`, name: pieceOf(piece).name })),
    })),
  },
  {
    id: "sections",
    name: "Sections",
    entries: [{ href: "/sections", name: "All sections" }],
    folds: families.map(({ slug: family, name }) => ({
      id: `sections-${family}`,
      name,
      entries: sections
        .filter((section) => section.family === family)
        .map(({ slug, name }) => ({ href: `/sections/${slug}`, name })),
    })),
  },
  {
    id: "templates",
    name: "Templates",
    // One with a guide leads there. The others lead to their place on the page of them all, with their picture.
    entries: [
      { href: "/templates", name: "All templates" },
      ...templates.map(({ slug, name, app }) => ({ href: app ? `/${app}` : `/templates#${slug}`, name })),
    ],
  },
];

export const composer: Entry = { href: "/composer", name: "Composer" };

/** The folds a page is in, from the outside in. None, if it's in no part. */
export function foldsOf(path: string, among: readonly Fold[] = parts): readonly string[] {
  for (const { id, entries, folds = [] } of among) {
    if (entries.some(({ href }) => href === path)) return [id];
    const inside = foldsOf(path, folds);
    if (inside.length > 0) return [id, ...inside];
  }
  return [];
}
