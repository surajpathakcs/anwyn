"use client";

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "./api";
import { SessionEnded } from "./session-ended";
import type { Result, Session, User } from "./types";

interface Account {
  /** Undefined until we know, null when nobody is signed in. */
  session: Session | null | undefined;
  /** We couldn't find out. `again` tries once more. */
  failed: boolean;
  again: () => void;
  put: (session: Session | null) => void;
  /**
   * Makes a call. If the session has ended, or the sign-in is too old for what they want to change, it asks the person to
   * sign in on the spot, then makes the call again, so nothing they typed is lost. A call that breaks comes back with a
   * message, and never throws.
   */
  ask: <T>(call: () => Promise<Result<T>>) => Promise<Result<T>>;
}

const AccountContext = createContext<Account | null>(null);

export function useAccount(): Account {
  const account = use(AccountContext);
  if (!account) throw new Error("useAccount needs an AccountProvider around it");
  return account;
}

const broken = { ok: false, message: "That didn't go through. Check your connection and try again." } as const;
/** Whether nothing came back, so the call may have worked or not. */
export const isLost = (answer: Result<unknown>): boolean => answer === broken;

export function AccountProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  /** Who is being asked to sign in again. `isStale` when they're still signed in, but have been for too long. */
  const [asked, setAsked] = useState<{ user: User; isStale: boolean } | null>(null);
  const waiting = useRef<((back: boolean) => void)[]>([]);
  const user = useRef<User | null>(null);

  useEffect(() => {
    let current = true;
    api.getSession().then(
      (found) => {
        if (!current) return;
        setSession(found);
        setFailed(false);
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [round]);
  useEffect(() => {
    if (session) user.current = session.user;
  }, [session]);

  const ask = useCallback(async <T,>(call: () => Promise<Result<T>>): Promise<Result<T>> => {
    try {
      const first = await call();
      if (first.ok || !user.current) return first;
      const { reason } = first;
      if (reason !== "signed-out" && reason !== "stale") return first;
      setAsked({ user: user.current, isStale: reason === "stale" });
      const isBack = await new Promise<boolean>((resolve) => waiting.current.push(resolve));
      if (isBack) return await call();
      return { ok: false, reason, message: reason === "stale" ? "Nothing was changed." : "You're signed out." };
    } catch {
      return broken;
    }
  }, []);

  const finish = (back: Session | null): void => {
    setAsked(null);
    // Someone who was only asked to be sure is still signed in when they say no.
    if (back || !asked?.isStale) setSession(back);
    for (const resolve of waiting.current.splice(0)) resolve(back !== null);
  };

  const account = useMemo(
    () => ({ session, failed, again: () => setRound((n) => n + 1), put: setSession, ask }),
    [session, failed, ask],
  );
  return (
    <AccountContext value={account}>
      {children}
      {asked === null ? null : <SessionEnded {...asked} onBack={finish} onLeave={() => finish(null)} />}
    </AccountContext>
  );
}
