import type { CSSProperties } from "react";
import type { CodeFile } from "anwyn/code";
import type { MenuItem } from "anwyn/menu";
import { families, pageParts, type PartSlug } from "@/content/sections";
import { codeOf, looks, sites, type Look } from "@/content/sites";

type Parts = readonly PartSlug[];

/** What a visitor has put together. */
export interface Arrangement {
  parts: Parts;
  look: Look;
}
const first: Arrangement = { parts: sites[0].parts, look: looks[0] };

/** The arrangement in an address. What it doesn't know, or has already, is left out. */
export function readSite(query: Pick<URLSearchParams, "get">): Arrangement {
  const asked = query.get("parts");
  const known = [...new Set(asked?.split("."))].flatMap(
    (slug) => pageParts.find((part) => part.slug === slug)?.slug ?? [],
  );
  return {
    // Every part may have been taken away on purpose, but an address that makes no sense starts from the beginning.
    parts: known.length > 0 || asked === "" ? known : first.parts,
    look: looks.find(({ slug }) => slug === query.get("look")) ?? first.look,
  };
}

/** The other way round: "?parts=header.pricing&look=moss", without what is as it was at first. */
export function addressOf({ parts, look }: Arrangement): string {
  const query = [
    ...(parts.join() === first.parts.join() ? [] : [`parts=${parts.join(".")}`]),
    ...(look === first.look ? [] : [`look=${look.slug}`]),
  ].join("&");
  return query && `?${query}`;
}

/** A look as the sections read it: the names shadcn themes use, by day and by night. */
export const paintOf = ({ light, dark, serif }: Look): CSSProperties =>
  ({
    "--background": `light-dark(${light.background}, ${dark.background})`,
    "--foreground": `light-dark(${light.foreground}, ${dark.foreground})`,
    "--muted": `light-dark(${light.muted}, ${dark.muted})`,
    "--rule": `light-dark(${light.rule}, ${dark.rule})`,
    "--site-button": `light-dark(${light.button}, ${dark.button})`,
    fontFamily: serif ? "var(--font-newsreader), Georgia, serif" : undefined,
  }) as CSSProperties;

/** A header goes first, and a footer stays last. */
export function withPart(parts: Parts, part: PartSlug): Parts {
  if (part === "header") return [part, ...parts];
  return parts.at(-1) === "footer" ? [...parts.slice(0, -1), part, "footer"] : [...parts, part];
}

/** A menu of the parts that aren't on the page yet, by family. */
export const menuOf = (parts: Parts, onAdd: (part: PartSlug) => void): MenuItem[] =>
  families.flatMap(({ name, slug: family }): MenuItem[] => {
    const own = pageParts.filter((part) => part.family === family && !parts.includes(part.slug));
    if (own.length === 0) return [];
    return [
      { type: "heading", label: name },
      ...own.map((part) => ({ id: part.slug, label: part.name, onSelect: () => onAdd(part.slug) })),
    ];
  });

/** What to take away, coloured by its kind. The two without an ending of their own are for a terminal. */
export const filesOf = ({ parts, look }: Arrangement): CodeFile[] =>
  codeOf(parts, look).map((file) => (/\.(tsx|css)$/.test(file.name) ? file : { ...file, lang: "bash" }));

/** The part to look at after a change: the one that's new, the one that was moved, or what took a removed one's place. */
export function changedPart(before: Parts, after: Parts): PartSlug | undefined {
  const added = after.find((part) => !before.includes(part));
  if (added || after.length < before.length)
    return (
      added ??
      after[
        Math.min(
          before.findIndex((part) => !after.includes(part)),
          after.length - 1,
        )
      ]
    );
  const without = (parts: Parts, out: PartSlug) => parts.filter((part) => part !== out).join();
  // Two neighbours that change places have both moved. The one that's now higher was the one to look at.
  return after.find((part, i) => part !== before[i] && without(before, part) === without(after, part));
}
