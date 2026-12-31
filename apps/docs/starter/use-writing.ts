"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAccount } from "@/account/session";
import { dayFrom } from "./amounts";
import { newId } from "./ids";
import { linesOf, newLine, type TypedLine } from "./invoice-lines";
import type { Invoice } from "./types";

export interface Written {
  /** Of the invoice, before there is one. */
  id: string;
  client: string;
  email: string;
  /** The address we filled in for them, to take away again with the client it belongs to. */
  filled: string;
  due: string;
  lines: TypedLine[];
}

const start = (old: Invoice | null): Written => ({
  id: old?.id ?? newId(),
  client: old?.client ?? "",
  email: old?.email ?? "",
  filled: "",
  due: old?.due ?? dayFrom(14),
  lines: old ? linesOf(old.lines) : [newLine()],
});
const said = ({ client, email, due, lines }: Written): string =>
  JSON.stringify([client, email, due, lines.map(({ what, price }) => [what, price])]);

function find(key: string): Written | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(key) ?? "null") as Written | null;
    return kept && { ...kept, lines: kept.lines.map((line) => ({ ...line, key: newLine().key })) };
  } catch {
    return null;
  }
}
function keep(key: string, written: Written | null): void {
  try {
    if (written) sessionStorage.setItem(key, JSON.stringify(written));
    else sessionStorage.removeItem(key);
  } catch {
    // A private window may refuse. Then it's only kept until they leave the page.
  }
}

/**
 * What is typed in the form, kept in this tab until it's sent or thrown away, so that a look at another page costs
 * nothing. `old` is the draft it began as.
 */
export function useWriting(old: Invoice | null) {
  const { session } = useAccount();
  const key = `invoice ${session?.user.id ?? ""} ${session?.company?.id ?? ""} ${old?.id ?? "new"}`;
  const [found] = useState(() => find(key));
  const [written, setWritten] = useState(() => found ?? start(old));
  const [isBack, setBack] = useState(found !== null);
  const isDone = useRef(false);
  const isBlank = useRef(true);

  useEffect(() => {
    isBlank.current = said(written) === said(start(old));
    if (!isDone.current) keep(key, isBlank.current ? null : written);
  }, [key, old, written]);

  const again = useCallback(() => {
    setWritten(start(old));
    setBack(false);
  }, [old]);
  // Next.js may keep the page for when they come back. After an invoice has gone, that's for the next one.
  useEffect(() => {
    isDone.current = false;
    return () => {
      if (isDone.current) again();
      else setBack(!isBlank.current);
    };
  }, [again]);

  return {
    written,
    change: useCallback((part: Partial<Written>) => setWritten((now) => ({ ...now, ...part })), []),
    /** Whether it was half written, and they've come back to it. */
    isBack,
    again,
    /** It has been sent, or kept as a draft. */
    finish: () => {
      isDone.current = true;
      keep(key, null);
    },
  };
}
