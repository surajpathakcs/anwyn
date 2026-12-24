// The path for search engines. Pure.
import type { BreadcrumbsItem } from "./types";

function whole(href: string, base: string | undefined): string | null {
  try {
    return new URL(href, base).href;
  } catch {
    return null;
  }
}

/**
 * BreadcrumbList JSON-LD, safe to put in a script, or null when a link can't be made whole. Every step needs an address
 * but the last, so a crumb without one is left out.
 */
export function structured(items: readonly BreadcrumbsItem[], base: string | undefined): string | null {
  const steps: { name: string; item?: string }[] = [];
  for (const [i, { label, href }] of items.entries()) {
    if (href === undefined) {
      if (i === items.length - 1) steps.push({ name: label });
      continue;
    }
    const item = whole(href, base);
    if (item === null) return null;
    steps.push({ name: label, item });
  }
  const list = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: steps.map((step, i) => ({ "@type": "ListItem", position: i + 1, ...step })),
  };
  // Without "<" no label can close the script, or open a comment in it.
  return JSON.stringify(list).replace(/</g, "\\u003c");
}
