// Takes a film to a moment, one step at a time: asked again before it's there, it goes on to the last one asked for.

export interface Seeker {
  to: (at: number) => void;
  /** Where it is, or is going. */
  at: () => number;
  dispose: () => void;
}

export function createSeeker(video: HTMLVideoElement): Seeker {
  let wanted: number | null = null;
  let sent: number | null = null;

  const send = (): void => {
    // Before it knows its length it can't go anywhere. It's sent once it does.
    if (wanted === null || video.readyState === 0) return;
    sent = wanted;
    video.currentTime = wanted;
  };
  const onSeeked = (): void => {
    if (wanted !== null && wanted !== sent) send();
    else wanted = sent = null;
  };
  video.addEventListener("seeked", onSeeked);
  video.addEventListener("loadedmetadata", send);

  return {
    to(at) {
      wanted = at;
      if (sent === null) send();
    },
    at: () => wanted ?? video.currentTime,
    dispose() {
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("loadedmetadata", send);
    },
  };
}
