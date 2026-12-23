import { useEffect, useRef, useState, type ReactElement } from "react";
import { createSeeker } from "./seeker";
import { sourceOf, Sources } from "./sources";
import type { VideoProps } from "./types";

interface PreviewProps extends Pick<VideoProps, "src" | "crossOrigin"> {
  /** The moment to show, in seconds. */
  at: number;
}

/** A second, silent copy of the film that shows one frame. */
export function Preview({ src, crossOrigin, at }: PreviewProps): ReactElement {
  const ref = useRef<HTMLVideoElement>(null);
  const seeker = useRef<ReturnType<typeof createSeeker>>(undefined);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    seeker.current = createSeeker(video);
    // A server that can't send parts of a file leaves nothing to seek in: only the time is shown then.
    const onSeeked = (): void => setShown(video.seekable.length > 0 && video.seekable.end(0) > 0);
    video.addEventListener("seeked", onSeeked);
    return () => {
      video.removeEventListener("seeked", onSeeked);
      seeker.current?.dispose();
    };
  }, []);
  useEffect(() => seeker.current?.to(at), [at]);

  return (
    <video
      ref={ref}
      src={sourceOf(src)}
      crossOrigin={crossOrigin}
      className="anwyn-video-preview"
      data-anwyn-shown={shown || undefined}
      preload="metadata"
      muted
      playsInline
      disablePictureInPicture
      tabIndex={-1}
      aria-hidden="true"
    >
      <Sources src={src} />
    </video>
  );
}
