// The article's headings as sections and subsections.

export interface Heading {
  /** Its place among all the headings, in reading order. */
  at: number;
  id: string;
  text: string;
}
export interface Section extends Heading {
  subs: Heading[];
}

/** A heading's id from its text, as most Markdown renderers make them. */
export function slug(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-");
}

/** An id for a heading that has none: its slug, numbered from 2 while that's taken. */
export function freeId(text: string, taken: (id: string) => unknown) {
  const base = slug(text) || "section";
  let id = base;
  for (let n = 2; taken(id); n++) id = `${base}-${n}`;
  return id;
}

/** Adds the next heading to the outline, under the last section if it's a subsection. */
export function addHeading(found: Section[], heading: Heading, sub: boolean) {
  const last = found.length ? found[found.length - 1] : undefined;
  // A subsection before any section is shown as a section.
  if (sub && last) last.subs.push(heading);
  else found.push({ ...heading, subs: [] });
}

/** Every heading, in reading order. */
export function flatten(sections: readonly Section[]): Heading[] {
  return sections.flatMap((sec) => [sec, ...sec.subs]);
}

/** The index of the section holding heading `at`, or -1 before the first. */
export function openSection(sections: readonly Section[], at: number) {
  return sections.findIndex((sec, i) => at >= sec.at && (i === sections.length - 1 || at < sections[i + 1].at));
}
