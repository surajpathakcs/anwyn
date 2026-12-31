import type { ReactElement } from "react";
import { Video, type VideoProps } from "../../dist/video.js";

/** A film of ten seconds, in the middle of a page that scrolls. */
export function Stage({ src = "/film.mp4", opens }: Partial<Pick<VideoProps, "src" | "opens">>): ReactElement {
  return (
    <div style={{ padding: "300px 0 900px" }}>
      <Video
        src={src}
        opens={opens}
        poster="/fixture.svg"
        title="Colours"
        duration={10}
        chapters={[
          { at: 0, title: "One" },
          { at: 5, title: "Two" },
        ]}
        captions={[{ src: "/film.vtt", lang: "en", label: "English" }]}
      />
    </div>
  );
}
