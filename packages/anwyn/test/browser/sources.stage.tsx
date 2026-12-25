import { useEffect, useState, type ReactNode } from "react";
import { Cite, SourceList, Sources } from "../../dist/sources.js";

const items = [
  { id: "ferry", title: "Winter timetable", href: "https://www.calmac.co.uk/winter", text: "Last sailing 21:40." },
  { id: "house", title: "Notes for guests", text: "The key is under the blue pot. ".repeat(6) },
];

/** A text that can grow by a sentence at its start. */
export function Stage({ width = 420, dir, down = 0 }: { width?: number; dir?: string; down?: number }): ReactNode {
  const [more, setMore] = useState(false);
  const [gone, setGone] = useState(false);
  // Asked from outside, so that the focus stays where it is.
  useEffect(() => {
    const drop = (): void => setGone(true);
    window.addEventListener("drop-sources", drop);
    return () => window.removeEventListener("drop-sources", drop);
  }, []);
  return (
    <div dir={dir} style={{ width, padding: 20, paddingTop: 20 + down, font: "16px/1.5 sans-serif" }}>
      <button type="button" onClick={() => setMore(true)}>
        More
      </button>
      <Sources items={gone ? [] : items}>
        <p data-text="">
          {more && (
            <span>
              Your key waits outside
              <Cite id="house" />.{" "}
            </span>
          )}
          The last boat is in at 21:40
          <Cite id="ferry" />, and the porch light stays on until you are here
          <Cite ids={["ferry", "house"]} />.
        </p>
        <SourceList />
      </Sources>
    </div>
  );
}
