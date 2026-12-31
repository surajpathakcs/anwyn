"use client";

import { useEffect, useState } from "react";
import { Button } from "anwyn/button";
import { confirm } from "anwyn/confirm";
import { toast } from "anwyn/toast";
import "anwyn/button.css";
import "anwyn/confirm.css";
import "anwyn/toast.css";
import { api } from "./api";
import { useAccount } from "./session";
import { fromNow, SoftList } from "./settings-frame";
import type { Passkey } from "./types";

/** The passkeys that can sign them in, each with a way to remove it. Nothing when there are none. `title` goes above. */
export function Passkeys({ title }: { title?: string }) {
  const { ask } = useAccount();
  const [passkeys, setPasskeys] = useState<Passkey[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const [had, setHad] = useState(false);

  useEffect(() => {
    let current = true;
    void ask(() => api.listPasskeys()).then((answer) => {
      if (!current) return;
      setFailed(!answer.ok);
      if (!answer.ok) return;
      setPasskeys(answer.data);
      setHad(answer.data.length > 0);
    });
    return () => {
      current = false;
    };
  }, [ask, round]);

  async function remove({ id, name }: Passkey) {
    const yes = await confirm({
      title: "Remove this passkey?",
      text: `${name}: it can't sign you in from now on. Your device may still offer it until you delete it there too.`,
      action: "Remove",
      danger: true,
    });
    if (!yes) return;
    const answer = await ask(() => api.removePasskey({ id }));
    if (answer.ok) {
      setPasskeys(answer.data);
      toast.done("That passkey is removed");
    } else toast.failed("It still works", { text: answer.message });
  }

  if (failed) {
    return (
      <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
        Your passkeys didn&apos;t load.
        <Button variant="plain" onClick={() => setRound((n) => n + 1)}>
          Try again
        </Button>
      </p>
    );
  }
  // Kept after the last one goes, so its row can fold.
  if (!passkeys || !had) return null;
  return (
    <div className="transition-opacity duration-600 starting:opacity-0 [&_li:last-child>div>div]:border-b-0 [&_li:last-child>div>div]:pb-0">
      {title && passkeys.length > 0 ? (
        <p className="mb-1 leading-7 text-pretty text-muted-foreground">{title}</p>
      ) : null}
      <SoftList items={passkeys} idOf={({ id }) => id}>
        {(passkey) => (
          <>
            <div className="min-w-0 flex-1">
              <p className="break-words">{passkey.name}</p>
              {passkey.added ? <p className="text-sm text-muted-foreground">Added {fromNow(passkey.added)}</p> : null}
            </div>
            <Button variant="plain" onClick={() => void remove(passkey)}>
              Remove<span className="sr-only"> passkey: {passkey.name}</span>
            </Button>
          </>
        )}
      </SoftList>
    </div>
  );
}
