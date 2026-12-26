"use client";

// Goes in place of the pretend `account/api.ts`. It passes every call to your server and knows nothing itself.
import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "better-auth/client";
import { inside } from "@/account/base";
import type { AccountApi, Result } from "@/account/types";

const client = createAuthClient({ plugins: [passkeyClient()] });

async function send(call: string, ask: object = {}): Promise<unknown> {
  const answer = await fetch("/api/account", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ call, ask }),
  });
  if (!answer.ok) throw new Error(`${call} answered ${String(answer.status)}`);
  return answer.json();
}

/** Google's page and the passkey window belong to the browser, so these don't go through `send`. */
async function continueWith({ way }: { way: "google" | "passkey" }): Promise<Result<{ to?: string }>> {
  if (way === "google") {
    const { data } = await client.signIn.social({ provider: "google", callbackURL: inside, disableRedirect: true });
    return data?.url
      ? { ok: true, data: { to: data.url } }
      : { ok: false, message: "Google isn't available just now. Use your email instead." };
  }
  const { error } = await client.signIn.passkey();
  return error
    ? { ok: false, message: "No passkey was used. If you don't have one here yet, use your email instead." }
    : { ok: true, data: {} };
}

/** Lets someone who is signed in use this device's passkey from now on. */
async function addPasskey(): Promise<Result> {
  const { error } = await client.passkey.addPasskey();
  return error ? { ok: false, message: "No passkey was added." } : { ok: true, data: undefined };
}

export const api = new Proxy({ continueWith, addPasskey } as AccountApi, {
  get: (own, call: string) => Reflect.get(own, call) ?? ((ask?: object) => send(call, ask)),
});
