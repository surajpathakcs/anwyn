import { useCallback, useSyncExternalStore, type RefObject } from "react";

/** An iPhone can only fill the screen with the film itself, in its own player. */
interface PhoneVideo extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
}

const watch = (onChange: () => void): (() => void) => {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
};

/** Whether `frame` fills the screen, and what makes it do so or stop. */
export function useFull(frame: RefObject<HTMLElement | null>): [boolean, () => void] {
  const full = useSyncExternalStore(
    watch,
    () => !!document.fullscreenElement && document.fullscreenElement === frame.current,
    () => false,
  );
  const toggle = useCallback((): void => {
    const el = frame.current;
    if (!el) return;
    const refused = (): void => undefined; // it stays as it is
    if (document.fullscreenElement) document.exitFullscreen().catch(refused);
    else if (document.fullscreenEnabled) el.requestFullscreen().catch(refused);
    else el.querySelector<PhoneVideo>(".anwyn-video-film")?.webkitEnterFullscreen?.();
  }, [frame]);
  return [full, toggle];
}
