// Who the pretend books belong to: whoever is signed in to the pretend account. connect-starter brings another one of
// these, that asks your real account. Delete it with pretend.ts.
import { demo, read, setMishap } from "@/account/demo";
import { billingNow } from "@/account/demo-billing";
import type { Role } from "@/account/types";
import type { Standing } from "./rules";

export interface Who {
  /** The name their books are kept under. */
  shelf: string;
  role: Role;
  standing: Standing;
}

/** Takes as long as a real one, and fails when there's no connection. */
export async function travel(signal?: AbortSignal): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, typeof window === "undefined" ? 0 : 420);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("No longer wanted", "AbortError"));
    });
  });
  if (read().on.includes("offline")) throw new Error("No connection");
}

/** Null when nobody is signed in, or they have no company yet. */
export async function who(signal?: AbortSignal): Promise<Who | null> {
  await travel(signal);
  if (read().on.includes("end")) {
    setMishap("end", false);
    await demo.signOut();
  }
  const { session, devices } = read();
  if (!session?.company) return null;
  // "Start over" makes this browser a new device, and what was kept before is left behind.
  const device = devices.find(({ isThis }) => isThis)?.seen ?? "";
  return { shelf: `${device} ${session.user.id} ${session.company.id}`, role: session.role, standing: billingNow() };
}
