import { useState, type ReactNode } from "react";
import { ThemeSwitch } from "../../dist/theme-switch.js";

export function Stage(): ReactNode {
  const [dark, setDark] = useState(false);
  return (
    <div style={{ position: "fixed", inset: 0, background: dark ? "#111" : "#fff" }}>
      <ThemeSwitch dark={dark} onDarkChange={setDark} style={{ position: "absolute", top: 20, left: 20 }} />
    </div>
  );
}
