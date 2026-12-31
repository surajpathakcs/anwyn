import type { ReactElement } from "react";
import { Embed, type EmbedProps } from "../../dist/embed.js";

/** A film in the middle of a page that scrolls. The test answers for YouTube and Vimeo itself. */
export function Stage({
  src = "https://youtu.be/aqz-KE-bpKQ",
  opens,
}: Partial<Pick<EmbedProps, "src" | "opens">>): ReactElement {
  return (
    <div style={{ padding: "300px 0 900px" }}>
      <Embed src={src} opens={opens} poster="/fixture.svg" title="Bunny" duration={596} />
    </div>
  );
}
