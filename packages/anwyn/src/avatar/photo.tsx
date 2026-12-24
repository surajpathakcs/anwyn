// The photo, unseen until it has loaded and is decoded.
import { useRef, useState, type ReactElement, type RefObject } from "react";
import { useHydrated } from "../internal/hydrated";
import { whenImageReady } from "../internal/image";
import { useIsoLayoutEffect } from "../internal/ref";

/** Give it its src as its key: another photo starts over, so nobody is seen with somebody else's face. */
export function Photo({ src, met }: { src: string; met: RefObject<boolean> }): ReactElement {
  const img = useRef<HTMLImageElement>(null);
  // Over the server's page the initials have been seen already.
  const [served] = useState(!useHydrated());
  const [state, setState] = useState<"waiting" | "there" | "arrived">("waiting");

  useIsoLayoutEffect(() => {
    const el = img.current;
    if (!el) return;
    // One the browser still has is there before the first paint: no initials, no fade.
    if (!served && !met.current && el.complete && el.naturalWidth > 0) {
      setState("there");
      return;
    }
    const stop = new AbortController();
    whenImageReady(el, stop.signal).then(
      () => {
        if (!stop.signal.aborted) setState("arrived");
      },
      () => undefined,
    );
    return () => stop.abort();
  }, [served, met]);

  return (
    <img
      ref={img}
      className="anwyn-avatar-photo"
      src={src}
      alt=""
      decoding="async"
      draggable={false}
      data-state={state}
    />
  );
}
