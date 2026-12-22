import type { ReactElement } from "react";
import { samples, type SampleFile } from "@/content/samples";

/** One line crediting the photographers of the sample photos shown on a page. */
export function PhotoCredits({ files }: { files: SampleFile[] }): ReactElement {
  const people: { name: string; url: string }[] = [];
  for (const file of files) {
    const s = samples[file];
    if (!people.some((x) => x.name === s.photographer)) people.push({ name: s.photographer, url: s.url });
  }
  return (
    <p className="mt-16 text-sm leading-6 text-muted">
      {people.length > 1 ? "Photos: " : "Photo: "}
      {people.map((x, i) => (
        <span key={x.name}>
          {i > 0 ? (i === people.length - 1 ? " and " : ", ") : null}
          <a href={x.url} className="underline underline-offset-2">
            {x.name}
          </a>
        </span>
      ))}
      {" on Unsplash."}
    </p>
  );
}
