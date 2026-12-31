"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "anwyn/button";
import { Dialog } from "anwyn/dialog";
import "anwyn/button.css";
import "anwyn/dialog.css";
import { api } from "./api";
import { ways } from "./base";
import { CodeStep } from "./code-step";
import { PasswordStep } from "./password-step";
import { rise } from "./stage";
import type { Session, User } from "./types";

interface SessionEndedProps {
  user: User;
  /** They're still signed in, but too long ago for what they want to change. */
  isStale: boolean;
  onBack: (session: Session) => void;
  onLeave: () => void;
}

/** How long the dialog takes to leave, in milliseconds. */
const LEAVING = 480;

/** Asks someone to sign in again over the page they're on, so nothing there is lost. */
export function SessionEnded({ user, isStale, onBack, onLeave }: SessionEndedProps) {
  const { email } = user;
  const [isOpen, setOpen] = useState(true);
  const hasPassword = ways.password && Boolean(user.hasPassword);
  const [way, setWay] = useState<"password" | "code">(hasPassword ? "password" : "code");
  const [again, setAgain] = useState<number | null>(null);
  /** Why no code was sent. */
  const [refused, setRefused] = useState<{ message: string; isFull: boolean } | null>(null);
  const isAsked = useRef(false);

  const send = useCallback(() => {
    const refuse = (message = "The code couldn't be sent.", isFull = false) => setRefused({ message, isFull });
    api.sendCode({ email }).then(
      (answer) => {
        if (answer.ok) setAgain(answer.data.again);
        else refuse(answer.message ?? answer.errors?.email, answer.reason === "too-many");
      },
      () => refuse("The code couldn't be sent. Check your connection."),
    );
  }, [email]);
  useEffect(() => {
    if (way !== "code" || isAsked.current) return;
    isAsked.current = true;
    send();
  }, [way, send]);

  const close = (then: () => void): void => {
    setOpen(false);
    setTimeout(then, LEAVING);
  };
  const done = (session: Session) => close(() => onBack(session));

  return (
    <Dialog
      open={isOpen}
      onClose={() => close(onLeave)}
      closeLabel={isStale ? "Close" : "Sign out"}
      title={isStale ? "Is it still you?" : "You've been signed out"}
      text={
        isStale
          ? "This changes how your account is opened, so sign in once more. Then it carries on."
          : "It happens after a while, to keep your account safe. What you typed is still here."
      }
    >
      {way === "password" ? (
        <PasswordStep email={email} isFixed onDone={done} onCode={() => setWay("code")} />
      ) : (
        <div className="min-h-44">
          {refused ? (
            <div className={rise}>
              <p role="alert" className="mb-5 leading-7">
                {refused.message}
              </p>
              {refused.isFull ? (
                <CodeStep email={email} again={0} isLast onDone={done} />
              ) : (
                <Button
                  className="w-full"
                  onClick={() => {
                    setRefused(null);
                    send();
                  }}
                >
                  Try again
                </Button>
              )}
            </div>
          ) : again === null ? (
            <p className="py-4 text-sm text-muted-foreground" aria-live="polite">
              Sending a code to {email}
            </p>
          ) : (
            <div className={rise}>
              <p className="mb-5 leading-7">
                We sent a code to <span className="font-medium break-words">{email}</span>.
              </p>
              <CodeStep email={email} again={again} onDone={done} />
            </div>
          )}
        </div>
      )}
      {way === "code" && refused && hasPassword ? (
        <Button variant="soft" className="mt-4 w-full" onClick={() => setWay("password")}>
          Use your password instead
        </Button>
      ) : null}
      <Button variant="plain" className="mt-2 w-full" onClick={() => close(onLeave)}>
        {isStale ? "Leave it as it is" : "Leave without signing in"}
      </Button>
    </Dialog>
  );
}
