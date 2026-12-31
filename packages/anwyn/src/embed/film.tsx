import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import type { Provider } from "./address";
import { keepFocus } from "./keep-focus";
import { pressed, request, type Playing } from "./remote";
import { listen, type Heard } from "./talk";

interface FilmProps {
  /** Their player's address, or null once it has stopped. */
  url: string | null;
  provider: Provider;
  title: string;
  /** Covers their player until it has loaded. */
  poster: string | undefined;
  /** Keeps the keyboard here after a press on their player, so that Escape still closes it. */
  keeps: boolean;
  onHear: (heard: Heard) => void;
}

/** Their player, under our picture until it's there. */
export function Film({ url, provider, title, poster, keeps, onHear }: FilmProps): ReactElement {
  const film = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  /** As they last told us. */
  const now = useRef<Playing>({ at: 0, playing: true, muted: false });
  const talk = useRef<ReturnType<typeof listen> | null>(null);
  const latest = useLatest(onHear);
  const [loaded, setLoaded] = useState(false);

  useIsoLayoutEffect(() => {
    if (!url || !frame.current) return;
    const heard = listen(frame.current, provider, (what) => {
      const { at, playing, muted } = { ...now.current, ...what };
      now.current = { at, playing, muted };
      latest.current(what);
    });
    talk.current = heard;
    return () => {
      heard.dispose();
      talk.current = null;
    };
  }, [url, provider, latest]);

  useEffect(() => (keeps && film.current ? keepFocus(film.current) : undefined), [keeps]);

  /** With the focus kept here, the keys their player would have had are passed on. */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.target !== film.current || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.toLowerCase() === "f") {
      if (document.fullscreenElement) void document.exitFullscreen();
      // An iPhone has no way to, and it may be refused elsewhere: then nothing happens, as with their own button.
      else if (document.fullscreenEnabled) void frame.current?.requestFullscreen().catch(() => undefined);
      return;
    }
    const change = pressed(event.key, now.current);
    if (!change) return;
    event.preventDefault();
    now.current = { ...now.current, ...change };
    talk.current?.tell(request(provider, change));
  };

  return (
    <div
      ref={film}
      onKeyDown={onKeyDown}
      className="anwyn-embed-film"
      tabIndex={-1}
      data-anwyn-shown={url !== null && loaded ? true : undefined}
    >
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
