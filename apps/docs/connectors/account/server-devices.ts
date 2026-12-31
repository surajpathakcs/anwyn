// The calls about where someone is signed in, and the passkeys that can sign them in.
import { getAuthenticatorName } from "@better-auth/passkey";
import { ways } from "@/account/base";
import type { Device, Passkey } from "@/account/types";
import { auth } from "./auth";
import { failure, iso, ok, signedOut, text, type Calls, type Visit } from "./visit";

/** "Chrome on Windows", from what a browser calls itself. */
function deviceName(agent: string): string {
  const pick = (names: [RegExp, string][], other: string) => names.find(([is]) => is.test(agent))?.[1] ?? other;
  const browser = pick(
    [
      [/Edg\//, "Edge"],
      [/OPR\//, "Opera"],
      [/Firefox|FxiOS/, "Firefox"],
      [/Chrome|CriOS/, "Chrome"],
      [/Safari/, "Safari"],
    ],
    "A browser",
  );
  const system = pick(
    [
      [/iPhone/, "iPhone"],
      [/iPad/, "iPad"],
      [/Android/, "Android"],
      [/Windows/, "Windows"],
      [/Mac OS X/, "Mac"],
      [/Linux/, "Linux"],
    ],
    "",
  );
  return system ? `${browser} on ${system}` : browser;
}

async function sessionsOf(visit: Visit): Promise<{ id: string; token: string; device: Device }[] | null> {
  const mine = await visit.session();
  if (!mine) return null;
  const found = await (await auth.$context).internalAdapter.listSessions(mine.user.id);
  return found
    .filter(({ expiresAt }) => new Date(expiresAt) > new Date())
    .map(({ id, token, userAgent, ipAddress, updatedAt }) => ({
      id,
      token,
      device: {
        id,
        name: deviceName(userAgent ?? ""),
        place: ipAddress ? ipAddress : "Somewhere we can't tell",
        seen: iso(updatedAt),
        isThis: id === mine.sessionId,
      },
    }));
}

interface PasskeyRow {
  id: string;
  name?: string | null;
  aaguid?: string | null;
  createdAt?: string | null;
}
type Mine = "listDevices" | "signOutDevice" | "listPasskeys" | "removePasskey";

export const deviceCalls: Pick<Calls, Mine> = {
  async listDevices(visit) {
    const sessions = await sessionsOf(visit);
    return sessions ? ok(sessions.map(({ device }) => device)) : signedOut;
  },
  async signOutDevice(visit, ask) {
    const sessions = await sessionsOf(visit);
    if (!sessions) return signedOut;
    // The browser knows a device by its id. Its token would let anyone who saw it sign in.
    const token = sessions.find(({ id }) => id === ask.id)?.token;
    if (ask.id === "others") await visit.go("/revoke-other-sessions", {});
    else if (token) await visit.go("/revoke-session", { token });
    return deviceCalls.listDevices(visit, {});
  },

  async listPasskeys(visit) {
    if (!ways.passkey) return ok([]);
    const { data, code } = await visit.go("/passkey/list-user-passkeys");
    if (code) return failure(code);
    return ok(
      (data as PasskeyRow[]).map(({ id, name, aaguid, createdAt }): Passkey => ({
        id,
        // Such as "iCloud Keychain". Some don't say what they are.
        name: name || getAuthenticatorName(aaguid) || "A passkey",
        added: createdAt ? iso(createdAt) : "",
      })),
    );
  },
  async removePasskey(visit, ask) {
    if (!ways.passkey) return ok([]);
    const { code } = await visit.go("/passkey/delete-passkey", { id: text(ask.id, 100) });
    // Gone already is as good as gone.
    return code && code !== "PASSKEY_NOT_FOUND" ? failure(code) : deviceCalls.listPasskeys(visit, {});
  },
};
