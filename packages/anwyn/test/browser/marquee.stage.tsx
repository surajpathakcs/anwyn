import type { ReactNode } from "react";
import { Marquee } from "../../dist/marquee.js";

export function Stage(): ReactNode {
  return (
    <Marquee label="Makers" speed={60}>
      {["Oats", "Wool", "Honey"].map((word) => (
        <a key={word} href={"#" + word} style={{ fontSize: 32 }}>
          {word}
        </a>
      ))}
    </Marquee>
  );
}
