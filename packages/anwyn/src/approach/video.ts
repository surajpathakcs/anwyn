// Plays the picture's videos, without sound, only while they're in view.
import { observeInView } from "../internal/in-view";

export function playInView(media: HTMLElement): () => void {
  const videos = [...media.querySelectorAll("video")];
  if (videos.length === 0) return () => {};
  const unwatch = observeInView(media, (inView) => {
    for (const video of videos) {
      if (!inView) video.pause();
      else {
        video.muted = true;
        video.playsInline = true;
        // A browser may refuse, and then the poster stays.
        void Promise.resolve(video.play()).catch(() => undefined);
      }
    }
  });
  return () => {
    unwatch();
    videos.forEach((video) => video.pause());
  };
}
