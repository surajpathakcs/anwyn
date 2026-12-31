"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/account/api";
import { useAccount } from "@/account/session";
import { GettingStarted } from "@/sections/getting-started";
import { invoices, settings } from "./base";
import { hideStart } from "./data";

interface StartProps {
  hasSent: boolean;
  hasReadReminder: boolean;
  onReadReminder: () => void;
  onHidden: () => void;
}

/** The first steps of a new account. Each ticks when it has really been done, wherever that was. */
export function Start({ hasSent, hasReadReminder, onReadReminder, onHidden }: StartProps) {
  const { ask } = useAccount();
  // Null until we know. If it can't be found out, the step stays open: it leads to the right page either way.
  const [hasTeam, setTeam] = useState<boolean | null>(null);
  useEffect(() => {
    let isCurrent = true;
    void ask(() => api.getTeam()).then((answer) => {
      if (isCurrent) setTeam(answer.ok && answer.data.members.length + answer.data.invites.length > 1);
    });
    return () => {
      isCurrent = false;
    };
  }, [ask]);

  const hide = useCallback(async () => {
    // The button folds away with the rest.
    document.getElementById("overview")?.focus({ preventScroll: true });
    const answer = await ask(hideStart);
    if (!answer.ok) throw new Error("Not hidden");
    onHidden();
  }, [ask, onHidden]);

  if (hasTeam === null) return null;
  return (
    <GettingStarted
      onHide={hide}
      steps={[
        {
          id: "invoice",
          title: "Send your first invoice",
          text: "Start with a client who pays on time. You see it as they will before it goes.",
          isDone: hasSent,
          action: { label: "Write one", href: `${invoices}/new` },
        },
        {
          id: "reminder",
          title: "Read the reminder",
          text: "It’s written already. Change it until it sounds like you, and save it.",
          isDone: hasReadReminder,
          action: { label: "Read it", onPress: onReadReminder },
        },
        {
          id: "team",
          title: "Invite someone",
          text: "A colleague, or whoever does the books. They get their own way in.",
          isDone: hasTeam,
          action: { label: "Open Team", href: `${settings}/team` },
        },
      ]}
    />
  );
}
