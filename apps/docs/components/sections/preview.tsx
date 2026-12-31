"use client";

import { useEffect, useRef, useState } from "react";
import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";

const SCREENS = { desktop: { width: 1280, height: 800 }, phone: { width: 390, height: 780 } };
type Screen = keyof typeof SCREENS;

/** A section running in a page of its own, at the size of a desktop screen or a phone. */
export function SectionPreview({ slug, name }: { slug: string; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<Screen>("desktop");
  const [room, setRoom] = useState(SCREENS.desktop.width);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setRoom(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const { width, height } = SCREENS[screen];
  const scale = Math.min(1, room / width);
  const src = `/frames/sections/${slug}`;

  return (
    <div className="mt-10">
      <div className="flex items-center justify-between">
        <Tabs
          label="Screen"
          value={screen}
          onValueChange={(id) => setScreen(id === "phone" ? "phone" : "desktop")}
          tabs={[
            { id: "desktop", label: "Desktop" },
            { id: "phone", label: "Phone" },
          ]}
          className="text-sm"
        />
        <a href={src} target="_blank" rel="noreferrer" className="text-sm text-muted hover:text-foreground">
          Open on its own
        </a>
      </div>
      <div ref={box} className="mt-4">
        <div
          className="mx-auto overflow-hidden rounded-2xl border border-edge"
          style={{ width: width * scale, height: height * scale }}
        >
          <iframe
            src={src}
            title={`${name}, on a ${screen}`}
            className="origin-top-left"
            style={{ width, height, transform: `scale(${scale})` }}
          />
        </div>
      </div>
    </div>
  );
}
