import { useState, type ReactNode } from "react";
import { CodeInput, Input } from "../../dist/input.js";

export function Stage(): ReactNode {
  const [email, setEmail] = useState("");
  const [left, setLeft] = useState(false);
  const [refused, setRefused] = useState(false);
  return (
    <div style={{ display: "grid", gap: 16, width: 360 }}>
      <Input
        label="Email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        onBlur={() => setLeft(true)}
        error={left && !email.includes("@") ? "An address has an @ in it." : null}
        valid={email.includes("@")}
      />
      <Input label="Password" type="password" />
      <CodeInput
        label="Code"
        error={refused ? "That isn't it." : null}
        onValueChange={() => setRefused(false)}
        onComplete={(code) => setRefused(code !== "482913")}
      />
    </div>
  );
}
