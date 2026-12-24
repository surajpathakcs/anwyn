// Whether it's playing, where it got to, and the verbs that change that.
import { useRef, useState, type RefObject } from "react";
import { preconnect } from "react-dom";
import { focusBack } from "../internal/focus-back";
import { useIsoLayoutEffect } from "../internal/ref";
import { ORIGINS, playerUrl, type Film } from "./address";
import type { Heard } from "./talk";

interface Session {
  src: string;
  url: string;
  leaving: boolean;
}

interface Options {
  src: string;
  film: Film | null;
  start: number | undefined;
  params: Readonly<Record<string, string>> | undefined;
  inline: boolean;
  root: RefObject<HTMLElement | null>;
  still: RefObject<HTMLButtonElement | null>;
}

export function useEmbed({ src, film, start, params, inline, root, still }: Options) {
  const [session, setSession] = useState<Session | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const reached = useRef<{ src: string; at: number } | null>(null);
  const returns = useRef(false);
  // Another film starts afresh.
  const now = session?.src === src ? session : null;
  const playing = now !== null && !now.leaving;

  const close = (): void => setSession((was) => was && { ...was, leaving: true });
  const gone = (): void => setSession(null);

  // In place, the focus goes from the picture to the player and back, since each takes the other's place.
  useIsoLayoutEffect(() => {
    if (!inline) return;
    if (playing) root.current?.querySelector<HTMLElement>(".anwyn-embed-film")?.focus({ preventScroll: true });
    else if (returns.current) focusBack(still.current, true);
    returns.current = false;
  }, [playing, inline, root, still]);

  return {
    phase: now ? (now.leaving ? ("leaving" as const) : ("open" as const)) : ("rest" as const),
    url: playing ? now.url : null,
    ended: over === src,
    warm(): void {
      if (film) preconnect(ORIGINS[film.provider]);
    },
    play(): void {
      if (!film) return;
      const at = reached.current?.src === src ? reached.current.at : (start ?? film.start);
      setOver(null);
      setSession({ src, url: playerUrl(film, at, params, window.location.origin), leaving: false });
    },
    hear({ at, ended }: Heard): void {
      if (at !== undefined) reached.current = { src, at };
      if (!ended) return;
      reached.current = null;
      setOver(src);
      returns.current = !!root.current?.contains(document.activeElement);
      if (document.fullscreenElement) void document.exitFullscreen();
      if (inline) gone();
      else close();
    },
    close,
    gone,
  };
}
