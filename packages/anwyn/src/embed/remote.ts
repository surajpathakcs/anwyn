// The keys people use on a film, as messages their player understands. Pure.
import type { Provider } from "./address";

export interface Playing {
  /** In seconds. */
  at: number;
  playing: boolean;
  muted: boolean;
}

/** How far an arrow key goes, in seconds. */
const STEP = 5;

/** What the film becomes when a key is pressed, or null when the key means nothing here. */
export function pressed(key: string, now: Playing): Partial<Playing> | null {
  switch (key.toLowerCase()) {
    case " ":
    case "k":
      return { playing: !now.playing };
    case "m":
      return { muted: !now.muted };
    case "arrowleft":
      return { at: Math.max(0, now.at - STEP) };
    case "arrowright":
      return { at: now.at + STEP };
    default:
      return null;
  }
}

/** One change, as their player is asked for it. */
export function request(provider: Provider, { at, playing, muted }: Partial<Playing>): object {
  if (provider === "vimeo") {
    if (at !== undefined) return { method: "setCurrentTime", value: at };
    if (muted !== undefined) return { method: "setMuted", value: muted };
    return { method: playing ? "play" : "pause" };
  }
  const command = (func: string, ...args: unknown[]): object => ({ event: "command", func, args });
  if (at !== undefined) return command("seekTo", at, true);
  if (muted !== undefined) return command(muted ? "mute" : "unMute");
  return command(playing ? "playVideo" : "pauseVideo");
}
