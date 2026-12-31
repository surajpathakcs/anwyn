import { useSyncExternalStore } from "react";
import { visitors } from "./content";

const changed = "visitor-changed";
const subscribe = (listener: () => void): (() => void) => {
  window.addEventListener(changed, listener);
  window.addEventListener("popstate", listener);
  return () => {
    window.removeEventListener(changed, listener);
    window.removeEventListener("popstate", listener);
  };
};
const read = (): string => new URLSearchParams(location.search).get("for") ?? "";

/** Who the page is for now. It's kept in the address, so the page can be sent to someone as it is. */
export function useVisitor() {
  const asked = useSyncExternalStore(subscribe, read, () => "");
  const visitor = visitors.find(({ id }) => id === asked) ?? visitors[0];
  const choose = (id: string): void => {
    const url = new URL(location.href);
    url.searchParams.set("for", id);
    history.replaceState(history.state, "", url);
    window.dispatchEvent(new Event(changed));
    // Beside the choice, what they came for is at the top.
    if (matchMedia("(min-width: 64rem)").matches) window.scrollTo({ top: 0, behavior: "instant" });
  };
  return { visitor, choose };
}
