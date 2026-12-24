import { useRef, useState, type ReactElement } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import type { Provider } from "./address";
import { listen, type Heard } from "./talk";

interface FilmProps {
  /** Their player's address, or null once it has stopped. */
  url: string | null;
  provider: Provider;
  title: string;
  /** Covers their player until it has loaded. */
  poster: string | undefined;
  onHear: (heard: Heard) => void;
}

/** Their player, under our picture until it's there. */
export function Film({ url, provider, title, poster, onHear }: FilmProps): ReactElement {
  const frame = useRef<HTMLIFrameElement>(null);
  const talk = useRef<ReturnType<typeof listen> | null>(null);
  const latest = useLatest(onHear);
  const [loaded, setLoaded] = useState(false);

  useIsoLayoutEffect(() => {
    if (!url || !frame.current) return;
    const heard = listen(frame.current, provider, (what) => latest.current(what));
    talk.current = heard;
    return () => {
      heard.dispose();
      talk.current = null;
    };
  }, [url, provider, latest]);

  return (
    <div className="anwyn-embed-film" tabIndex={-1} data-anwyn-shown={url !== null && loaded ? true : undefined}>
      {url ? (
        <iframe
          ref={frame}
          src={url}
          title={title}
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => {
            setLoaded(true);
            talk.current?.hello();
          }}
        />
      ) : null}
      {poster ? <img src={poster} alt="" /> : null}
    </div>
  );
}
