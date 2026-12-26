"use client";

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "./api";
import { SessionEnded } from "./session-ended";
import type { Result, Session } from "./types";

interface Account {
  /** Undefined until we know, null when nobody is signed in. */
  session: Session | null | undefined;
  /** We couldn't find out. `again` tries once more. */
  failed: boolean;
  again: () => void;
  put: (session: Session | null) => void;
  /**
   * Makes a call. If the session has ended, it asks the person to sign in on the spot, then makes the call again, so
   * nothing they typed is lost. A call that breaks comes back with a message, and never throws.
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

export function AccountProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  /** Whose session ended, while they're asked to sign in again. */
  const [ended, setEnded] = useState<string | null>(null);
  const waiting = useRef<((back: boolean) => void)[]>([]);
  const email = useRef("");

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
    if (session) email.current = session.user.email;
  }, [session]);

  const ask = useCallback(async <T,>(call: () => Promise<Result<T>>): Promise<Result<T>> => {
    try {
      const first = await call();
      if (first.ok || first.reason !== "signed-out" || !email.current) return first;
      setEnded(email.current);
      const isBack = await new Promise<boolean>((resolve) => waiting.current.push(resolve));
      return isBack ? await call() : { ok: false, reason: "signed-out", message: "You're signed out." };
    } catch {
      return broken;
    }
  }, []);

  const finish = (back: Session | null): void => {
    setEnded(null);
    setSession(back);
    for (const resolve of waiting.current.splice(0)) resolve(back !== null);
  };

  const account = useMemo(
    () => ({ session, failed, again: () => setRound((n) => n + 1), put: setSession, ask }),
    [session, failed, ask],
  );
  return (
    <AccountContext value={account}>
      {children}
      {ended === null ? null : <SessionEnded email={ended} onBack={finish} onLeave={() => finish(null)} />}
    </AccountContext>
  );
}
