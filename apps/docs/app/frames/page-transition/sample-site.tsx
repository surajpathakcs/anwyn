"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PageTransition, type PageTransitionKind } from "anwyn/page-transition";
import "anwyn/page-transition.css";
import { places } from "./places";

/** The docs page around the frame chooses the kind, and asks for a visit to show it. */
export function SampleSite({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [kind, setKind] = useState<PageTransitionKind>("rise");

  useEffect(() => {
    // Every photo ready before its page is, as a site with preloading would have it.
    for (const { photo } of places) new Image().src = photo;
    const onMessage = (event: MessageEvent<{ kind?: PageTransitionKind }>): void => {
      if (event.origin !== location.origin || !event.data.kind) return;
      setKind(event.data.kind);
      requestAnimationFrame(() => document.querySelector<HTMLAnchorElement>("[data-next]")?.click());
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <PageTransition
      path={path}
      navigate={(href) => router.push(href)}
      kind={kind}
      logo={<span className="text-[clamp(2rem,9vw,5rem)] font-medium tracking-tighter">Farland</span>}
    >
      {children}
    </PageTransition>
  );
}
