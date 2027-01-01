"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const HOME = "anwyn.surajpathak.com";
const COUNTER = "https://www.surajpathak.com/api/visitors";
const OPTED_OUT = "anwyn-notrack";

/** Only the real site counts, and not for anyone who said no, here or in their browser. */
function counts() {
  if (window.location.hostname !== HOME) return false;
  if ((navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return false;
  try {
    return !localStorage.getItem(OPTED_OUT);
  } catch {
    return true;
  }
}

function send(what: Record<string, string | null>) {
  // Plain text, so the browser needn't ask the other address first.
  if (counts()) navigator.sendBeacon(COUNTER, JSON.stringify(what));
}

/**
 * Counts page views and copies, without cookies. What's kept is at https://www.surajpathak.com/privacy. Opening any page
 * with `?notrack` leaves that browser out from then on.
 */
export function Visits() {
  const path = usePathname();
  const last = useRef<string | null>(null);

  useEffect(() => {
    if (last.current === path) return;
    const arrived = last.current === null;
    last.current = path;
    const query = new URLSearchParams(window.location.search);
    if (query.has("notrack")) {
      try {
        localStorage.setItem(OPTED_OUT, "1");
      } catch {}
    }
    send({
      path,
      referrer: arrived ? document.referrer : null,
      source: arrived ? (query.get("ref") ?? query.get("utm_source")) : null,
    });
  }, [path]);

  useEffect(() => {
    const clicked = ({ target }: MouseEvent) => {
      const button =
        target instanceof Element && target.closest("[data-install], .anwyn-copy-button, .anwyn-code-copy");
      if (button) {
        const event = button.matches("[data-install]") ? "copy-install" : "copy";
        send({ path: window.location.pathname, event });
      }
    };
    document.addEventListener("click", clicked);
    return () => document.removeEventListener("click", clicked);
  }, []);

  return null;
}
