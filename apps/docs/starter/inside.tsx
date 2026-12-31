"use client";

import type { ReactNode } from "react";
import { useAccount } from "@/account/session";
import { Failed } from "./parts";
import { Waiting } from "./waiting";

/**
 * Goes around every page of the app, and shows it once we know who is asking. It's in the page and not in the shell, so
 * that Next.js has something of each page ready before it's opened.
 */
export function Inside({ children }: { children: ReactNode }) {
  const { session, failed, again } = useAccount();
  if (session?.company) return children;
  return failed ? <Failed again={again} /> : <Waiting />;
}
