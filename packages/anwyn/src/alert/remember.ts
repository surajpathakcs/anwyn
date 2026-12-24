// Remembers on this device that a message was closed. Storage may be off, or full: then it's only forgotten.
import { useSyncExternalStore } from "react";

const never = (): (() => void) => () => undefined;

function wasClosed(key: string): boolean {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

/** True if `key` was closed before. False on the server and over its markup, where the script has seen to it. */
export const useClosedBefore = (key: string | undefined): boolean =>
  useSyncExternalStore(
    never,
    () => key !== undefined && wasClosed(key),
    () => false,
  );

export function keepClosed(key: string): void {
  try {
    localStorage.setItem(key, "closed");
  } catch {
    // Asked again on the next visit.
  }
}

/** Runs as the browser reads the server's HTML, inside the message, before anything is painted. */
export const earlyScript = (key: string): string =>
  `try{if(localStorage.getItem(${JSON.stringify(key).replace(/</g, "\\u003c")})!==null)document.currentScript.parentNode.hidden=true}catch(e){}`;
