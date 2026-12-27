"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "anwyn/button";
import { Dialog } from "anwyn/dialog";
import "anwyn/button.css";
import "anwyn/dialog.css";
import { api } from "./api";
import { CodeStep } from "./code-step";
import { rise } from "./stage";
import type { Session } from "./types";

interface SessionEndedProps {
  email: string;
  onBack: (session: Session) => void;
  onLeave: () => void;
}

/** How long the dialog takes to leave, in milliseconds. */
const LEAVING = 480;

/** Asks someone to sign in again over the page they're on, so nothing there is lost. */
export function SessionEnded({ email, onBack, onLeave }: SessionEndedProps) {
  const [isOpen, setOpen] = useState(true);
  const [again, setAgain] = useState<number | "failed" | null>(null);
  const isAsked = useRef(false);

  const send = async () => {
    setAgain(null);
    try {
      const answer = await api.sendCode({ email });
      setAgain(answer.ok ? answer.data.again : "failed");
    } catch {
      setAgain("failed");
    }
  };
  useEffect(() => {
    if (isAsked.current) return;
    isAsked.current = true;
    api.sendCode({ email }).then(
      (answer) => setAgain(answer.ok ? answer.data.again : "failed"),
      () => setAgain("failed"),
    );
  }, [email]);

  const close = (then: () => void): void => {
    setOpen(false);
    setTimeout(then, LEAVING);
  };

  return (
    <Dialog
      open={isOpen}
      onClose={() => close(onLeave)}
      closeLabel="Sign out"
      title="You've been signed out"
      text="It happens after a while, to keep your account safe. What you typed is still here."
    >
      <div className="min-h-44">
        {again === null ? (
          <p className="py-4 text-sm text-muted-foreground" aria-live="polite">
            Sending a code to {email}
          </p>
        ) : again === "failed" ? (
          <div className={rise}>
            <p className="py-2 leading-7">The code couldn&apos;t be sent. Check your connection.</p>
            <Button className="mt-3 w-full" onClick={send}>
              Try again
            </Button>
          </div>
        ) : (
          <div className={rise}>
            <p className="mb-5 leading-7">
              We sent a code to <span className="font-medium break-words">{email}</span>.
            </p>
            <CodeStep email={email} again={again} onDone={(session) => close(() => onBack(session))} />
          </div>
        )}
      </div>
      <Button variant="plain" className="mt-2 w-full" onClick={() => close(onLeave)}>
        Leave without signing in
      </Button>
    </Dialog>
  );
}
