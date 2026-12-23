"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ThemeSwitch } from "anwyn/theme-switch";
import "anwyn/theme-switch.css";

const DARK = "(prefers-color-scheme: dark)";
const watch = (onChange: () => void): (() => void) => {
  const query = window.matchMedia(DARK);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Turns this whole page, until you leave it. */
export function ThemeSwitchDemo() {
  const system = useSyncExternalStore(
    watch,
    () => window.matchMedia(DARK).matches,
    () => false,
  );
  const [chosen, setChosen] = useState<boolean | null>(null);
  useEffect(() => () => document.documentElement.removeAttribute("data-theme"), []);

  return (
    <div className="mt-12 flex min-h-80 flex-col items-center justify-center gap-8 rounded-3xl bg-code p-8">
      <ThemeSwitch
        className="text-4xl"
        dark={chosen ?? system}
        onDarkChange={(dark) => {
          document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
          setChosen(dark);
        }}
      />
      <p className="text-sm text-muted">It turns this whole page. Press it twice, quickly.</p>
    </div>
  );
}
