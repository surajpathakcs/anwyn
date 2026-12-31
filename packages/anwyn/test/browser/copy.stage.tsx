import { useState, type ReactNode } from "react";
import { Copy } from "../../dist/copy.js";

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const LINK = "https://house.example/keys/loft/arrival-after-dark/9f3a2c";

/** A link to share, a code that has to be asked for, and one that can't be had. */
export function Stage({ dir }: { dir?: "rtl" }): ReactNode {
  const [room, setRoom] = useState("Loft");
  // Another part of the page changes it, without taking the focus.
  window.addEventListener("rename", () => setRoom("Byre"), { once: true });
  return (
    <div dir={dir} style={{ display: "grid", gap: 16, justifyItems: "start" }}>
      <Copy value={LINK} showValue data-testid="link" />
      <Copy value={room} data-testid="room" />
      <Copy
        data-testid="code"
        value={async () => {
          await wait(400);
          return "LOFT-2027";
        }}
      >
        Copy the door code
      </Copy>
      <Copy data-testid="lost" value={() => Promise.reject(new Error("gone"))}>
        Copy the invitation
      </Copy>
    </div>
  );
}
