// What a file is, from its name, and where a long name may be cut. Pure.

export type Kind = "code" | "text" | "image" | "data" | "file";

const KINDS: Record<Exclude<Kind, "file">, string> = {
  code: "js jsx ts tsx mjs cjs css scss html py rb go rs java c h cpp sh php swift vue svelte",
  text: "md mdx txt rtf doc docx pdf",
  image: "png jpg jpeg gif webp avif svg ico heic",
  data: "json yaml yml toml csv tsv xml sql xlsx",
};

const dotOf = (name: string): number => {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? dot : name.length;
};

export function kindOf(name: string): Kind {
  const ending = name.slice(dotOf(name) + 1).toLowerCase();
  const found = Object.entries(KINDS).find(([, endings]) => endings.split(" ").includes(ending));
  return (found?.[0] as Kind | undefined) ?? "file";
}

/** A start that may be cut short and an end that stays: the last letters and the extension. */
export function cut(name: string): [start: string, end: string] {
  const letters = Array.from(name);
  if (letters.length <= 16) return [name, ""];
  const extension = Array.from(name.slice(dotOf(name))).length;
  const keep = Math.min(12, extension + 4);
  return [letters.slice(0, -keep).join(""), letters.slice(-keep).join("")];
}
