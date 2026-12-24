"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Approach } from "anwyn/approach";
import "anwyn/approach.css";
import { fromQuery, NUMBERS, PICTURES, PLAY, READY, readSettings, SETTINGS, type Settings } from "./settings";

const PLAY_MS = 4000;
const STOPS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
const never = (): (() => void) => () => {};

/** Scrolls slowly from the start to the end, until the reader takes over. Returns how to stop it. */
function play(): () => void {
  const end = document.documentElement.scrollHeight - innerHeight;
  const from = scrollY < end - 1 ? scrollY : 0;
  let start: number | undefined;
  let frame = 0;
  const stop = (): void => {
    cancelAnimationFrame(frame);
    for (const name of STOPS) removeEventListener(name, stop);
  };
  const step = (now: number): void => {
    start ??= now;
    const t = Math.min(1, (now - start) / PLAY_MS);
    scrollTo({ top: from + (end - from) * t, behavior: "instant" });
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  for (const name of STOPS) addEventListener(name, stop, { passive: true });
  frame = requestAnimationFrame(step);
  return stop;
}

/** The piece in a window of its own. The docs page sends settings; on its own, the address holds them. */
export function Sample() {
  const query = useSyncExternalStore(
    never,
    () => location.search,
    () => "",
  );
  const [sent, setSent] = useState<Settings | null>(null);
  /** A picture that is gone: the page it was chosen on has been closed. */
  const [gone, setGone] = useState("");

  useEffect(() => {
    let stop = (): void => {};
    const onMessage = (event: MessageEvent<unknown>): void => {
      if (event.origin !== location.origin || event.source !== parent) return;
      const data = event.data as { type?: unknown; settings?: unknown } | null;
      if (data?.type === SETTINGS) setSent(readSettings(data.settings, location.origin));
      if (data?.type === PLAY) {
        stop();
        stop = play();
      }
    };
    addEventListener("message", onMessage);
    if (parent !== window) parent.postMessage({ type: READY }, location.origin);
    return () => {
      stop();
      removeEventListener("message", onMessage);
    };
  }, []);

  const { title, words, link, width, corners, length, shade, ...asked } =
    sent ?? fromQuery(query, typeof location === "undefined" ? "" : location.origin);
  const picture = asked.picture === gone ? PICTURES[0].src : asked.picture;
  const alt = PICTURES.find(({ src }) => src === picture)?.alt ?? "Your photo";

  return (
    <main>
      <Approach
        // eslint-disable-next-line @next/next/no-img-element -- may be a blob: address, which next/image can't load
        media={<img src={picture} alt={alt} onError={() => setGone(picture)} />}
        title={title || undefined}
        from={{
          // At its start the piece's own width holds, which also stops at 40rem.
          width: width === NUMBERS.width.initial ? undefined : `${width}%`,
          radius: `${corners}em`,
        }}
        length={length}
        shade={shade}
      >
        {words ? <p className="text-3xl font-medium tracking-tight text-balance sm:text-5xl">{words}</p> : null}
        {link ? (
          <p className="mt-6">
            <a href="#" className="underline underline-offset-4">
              {link}
            </a>
          </p>
        ) : null}
      </Approach>
    </main>
  );
}
