/** One file, as it grows. */
export const steps = [
  {
    id: "button",
    label: "A button",
    code: `export function Send({ onSend }) {
  return (
    <button onClick={onSend}>
      Send
    </button>
  );
}`,
  },
  {
    id: "busy",
    label: "It knows it's busy",
    code: `import { useState } from "react";

export function Send({ onSend }) {
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    await onSend();
    setBusy(false);
  }

  return (
    <button onClick={send} disabled={busy}>
      Send
    </button>
  );
}`,
  },
  {
    id: "says",
    label: "It says so",
    code: `import { useState } from "react";

export function Send({ onSend }) {
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    await onSend();
    setBusy(false);
  }

  return (
    <button onClick={send} disabled={busy}>
      {busy ? "Sending" : "Send"}
    </button>
  );
}`,
  },
] as const;

/** Longer than you'd want to see at once. */
export const long = `import { useState } from "react";

export function Send({ onSend }) {
  const [state, setState] = useState("idle");

  async function send() {
    setState("busy");
    try {
      await onSend();
      setState("sent");
    } catch {
      // Let them try again.
      setState("failed");
    }
  }

  return (
    <button onClick={send} disabled={state === "busy"}>
      {labels[state]}
    </button>
  );
}

const labels = {
  idle: "Send",
  busy: "Sending",
  sent: "Sent",
  failed: "Try again",
};`;

export const install = [
  { name: "npm", code: "npm i anwyn", lang: "bash" },
  { name: "pnpm", code: "pnpm add anwyn", lang: "bash" },
  { name: "yarn", code: "yarn add anwyn", lang: "bash" },
] as const;

export const change = `  .card {
-   transition: all 300ms;
+   transition: translate 420ms var(--house);
    border-radius: 1rem;
  }`;
