"use client";

import { ApiKeys, type ApiKey } from "@/sections/api-keys";

const keys: ApiKey[] = [
  {
    id: "1",
    name: "Website",
    hint: "sk_live_…4f2a",
    created: "2026-09-14T10:00:00Z",
    lastUsed: "2026-12-28T08:30:00Z",
  },
  {
    id: "2",
    name: "Nightly backup",
    hint: "sk_live_…c81d",
    created: "2026-06-02T10:00:00Z",
    lastUsed: "2026-12-27T02:00:00Z",
  },
  { id: "3", name: "Trying things out", hint: "sk_test_…09be", created: "2026-12-11T10:00:00Z" },
];

// Yours: make the secret on your server, and save only a hash of it.
async function create(name: string) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const secret = `sk_live_${[...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
  const key = { id: secret, name, hint: `sk_live_…${secret.slice(-4)}`, created: new Date().toISOString() };
  return { key, secret };
}

export default function Page() {
  return <ApiKeys keys={keys} onCreate={create} onRevoke={() => new Promise((resolve) => setTimeout(resolve, 900))} />;
}
