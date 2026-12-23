"use client";

import { ThemeSwitch } from "anwyn/theme-switch";
import "anwyn/theme-switch.css";
import { setDark, useDark } from "./store";

/** Turns the docs dark and light, and remembers which. */
export function SiteThemeSwitch({ className }: { className?: string }) {
  return <ThemeSwitch className={className} dark={useDark()} onDarkChange={setDark} />;
}
