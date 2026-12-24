import type { ReactElement } from "react";
import { Embed, type EmbedProps } from "../../dist/embed.js";

/** A film in the middle of a page that scrolls. The test answers for YouTube and Vimeo itself. */
export function Stage({
  src = "https://youtu.be/aqz-KE-bpKQ",
  open,
}: Partial<Pick<EmbedProps, "src" | "open">>): ReactElement {
  return (
    <div style={{ padding: "300px 0 900px" }}>
      <Embed src={src} open={open} poster="/fixture.svg" title="Bunny" duration={596} />
    </div>
  );
}
