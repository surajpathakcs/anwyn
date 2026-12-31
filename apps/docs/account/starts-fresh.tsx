"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";

/**
 * Next.js can keep a page you've left, to show it again as it was. That's wrong for these: someone who signs out would
 * find the last code there, or their password still in its field. This starts the page over once it's left.
 */
export function StartsFresh({ children }: { children: ReactNode }) {
  const [round, setRound] = useState(0);
  useEffect(() => () => setRound((n) => n + 1), []);
  return <Fragment key={round}>{children}</Fragment>;
}
