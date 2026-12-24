// Hears where their player is, by postMessage alone: none of their script runs on the page. No React.
import { ORIGINS, type Provider } from "./address";

export interface Heard {
  /** Where it is, in seconds. */
  at?: number;
  ended?: boolean;
  /** Vimeo says when it can be asked. */
  ready?: boolean;
}

type Bag = Partial<Record<string, unknown>>;
const bag = (value: unknown): Bag => (typeof value === "object" && value !== null ? value : {});

/** What a message of theirs says, if anything. */
export function hear(provider: Provider, data: unknown): Heard | null {
  let message = bag(data);
  if (typeof data === "string") {
    try {
      message = bag(JSON.parse(data));
    } catch {
      return null;
    }
  }
  const { event, info } = message;
  if (provider === "vimeo") {
    if (event === "ready") return { ready: true };
    if (event === "ended" || event === "finish") return { ended: true };
    const at = bag(message.data).seconds;
    return event === "timeupdate" && typeof at === "number" ? { at } : null;
  }
  if (event === "onStateChange") return info === 0 ? { ended: true } : null;
  if (event !== "infoDelivery") return null;
  const { currentTime: at, playerState } = bag(info);
  if (playerState === 0) return { ended: true };
  return typeof at === "number" ? { at } : null;
}

/** Listens to one frame. Call `hello` once it has loaded. A player that never answers is left alone. */
export function listen(
  frame: HTMLIFrameElement,
  provider: Provider,
  on: (heard: Heard) => void,
): { hello: () => void; dispose: () => void } {
  const origin = ORIGINS[provider];
  let again: ReturnType<typeof setInterval> | undefined;
  const post = (message: object): void => frame.contentWindow?.postMessage(JSON.stringify(message), origin);
  const ask = (): void => {
    if (provider === "youtube") post({ event: "listening", id: 1, channel: "widget" });
    else for (const value of ["timeupdate", "ended"]) post({ method: "addEventListener", value });
  };
  const stop = (): void => clearInterval(again);
  const onMessage = (event: MessageEvent): void => {
    if (event.origin !== origin || !frame.contentWindow || event.source !== frame.contentWindow) return;
    const heard = hear(provider, event.data);
    if (!heard) return;
    stop();
    if (heard.ready) ask();
    else on(heard);
  };
  window.addEventListener("message", onMessage);
  return {
    hello() {
      stop();
      ask();
      // YouTube's player may not be listening yet when its page has loaded.
      let tries = 0;
      again = setInterval(() => {
        ask();
        if (++tries === 20) stop();
      }, 250);
    },
    dispose() {
      stop();
      window.removeEventListener("message", onMessage);
    },
  };
}
