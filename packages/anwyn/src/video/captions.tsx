import { useEffect, useRef, type ReactElement } from "react";
import type { Film } from "./film";

interface CaptionsProps {
  film: Film;
  /** The language that is on. */
  lang: string | null;
}

/** The words of the browser's own track, in our type, and above the controls while those show. */
export function Captions({ film, lang }: CaptionsProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = ref.current;
    const { video } = film;
    if (!box || !video) return;
    const tracks = Array.from(video.textTracks);
    const track = tracks.find(({ language }) => language === lang);
    // "hidden" loads it and keeps time; the browser draws nothing itself.
    for (const each of tracks) each.mode = each === track ? "hidden" : "disabled";
    if (!track) return;

    const show = (): void => {
      box.replaceChildren(
        ...Array.from(track.activeCues ?? [], (cue) => {
          const line = document.createElement("p");
          if (cue instanceof VTTCue) line.append(cue.getCueAsHTML());
          return line;
        }),
      );
    };
    // In an iPhone's own full screen player ours can't be seen, so its own take over.
    const theirs = (): void => void (track.mode = "showing");
    const ours = (): void => void (track.mode = "hidden");
    track.addEventListener("cuechange", show);
    video.addEventListener("webkitbeginfullscreen", theirs);
    video.addEventListener("webkitendfullscreen", ours);
    show();
    return () => {
      track.removeEventListener("cuechange", show);
      video.removeEventListener("webkitbeginfullscreen", theirs);
      video.removeEventListener("webkitendfullscreen", ours);
      box.replaceChildren();
    };
  }, [film, lang]);

  return <div ref={ref} className="anwyn-video-captions" lang={lang ?? undefined} />;
}
