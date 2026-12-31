"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "anwyn/button";
import { CodeInput } from "anwyn/input";
import "anwyn/button.css";
import "anwyn/input.css";
import { api } from "./api";
import { useAccount } from "./session";
import type { Result, Session } from "./types";

interface CodeStepProps {
  /** Where the code was sent. */
  email: string;
  /** Seconds until another can be sent. */
  again: number;
  /** No more can be sent for now, so none is offered. The newest may still work. */
  isLast?: boolean;
  onDone: (session: Session) => void;
  /** What the code is for, if it isn't to sign in: how it's checked, and how another is sent. */
  check?: (code: string) => Promise<Result<Session>>;
  send?: () => Promise<Result<{ again: number }>>;
}

type Stage = "typing" | "checking" | "in";

/** Takes the code from the email. It checks itself on the last digit, so there's no button to look for. */
export function CodeStep({
  email,
  again,
  isLast = false,
  onDone,
  check: checkCode = (code) => api.checkCode({ email, code }),
  send: sendCode = () => api.sendCode({ email }),
}: CodeStepProps) {
  const { ask } = useAccount();
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<Stage>("typing");
  const [error, setError] = useState<string | null>(null);
  /** The code can't be used any more, however it's typed. */
  const [isSpent, setSpent] = useState(false);
  /** Too many were sent, or too many tried, for another to help. */
  const [isFull, setFull] = useState(isLast);
  const [left, setLeft] = useState(again);
  const [isSending, setSending] = useState(false);
  const [isFresh, setFresh] = useState(false);

  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, []);
  const isWaiting = left > 0;
  useEffect(() => {
    if (!isWaiting) return;
    const timer = setInterval(() => setLeft((now) => Math.max(0, now - 1)), 1000);
    return () => clearInterval(timer);
  }, [isWaiting]);

  const check = async (whole: string) => {
    if (stage !== "typing" || isSpent) return;
    setStage("checking");
    setError(null);
    const answer = await ask(() => checkCode(whole));
    if (answer.ok) {
      setStage("in");
      onDone(answer.data);
      return;
    }
    setStage("typing");
    const spent = answer.reason === "expired" || answer.reason === "too-many";
    // One with words of its own is about every code, not the one that was typed.
    const isLocked = answer.reason === "too-many" && !answer.errors?.code;
    setSpent(spent);
    if (isLocked) setFull(true);
    setError(
      spent && isFull && !isLocked
        ? "That code can't be used any more. Wait an hour, then ask for a new one."
        : (answer.errors?.code ?? answer.message ?? "That didn't work. Try the code again."),
    );
    // A lost connection keeps the digits. A wrong code makes room for the right one.
    if (answer.errors) setCode("");
    setFresh(false);
  };

  const send = async () => {
    setSending(true);
    const answer = await ask(sendCode);
    setSending(false);
    if (!answer.ok) {
      if (answer.reason === "too-many") setFull(true);
      setError(answer.message ?? answer.errors?.email ?? "The code couldn't be sent. Try again.");
      return;
    }
    setCode("");
    setError(null);
    setSpent(false);
    setFresh(true);
    setLeft(answer.data.again);
    input.current?.focus();
  };

  const note =
    stage === "checking" ? "Checking" : stage === "in" ? "That's the one" : isFresh ? "A new code is on its way" : "";

  return (
    <div>
      <CodeInput
        ref={input}
        label="Six digit code"
        name="code"
        value={code}
        onValueChange={(next) => {
          if (stage !== "typing") return;
          setCode(next);
          if (next && !isSpent) setError(null);
        }}
        onComplete={(whole) => void check(whole)}
        error={error}
        aria-busy={stage === "checking" || undefined}
      />
      {isSpent && isFull ? null : isSpent ? (
        <Button className="mt-5 w-full" status={isSending ? "busy" : "idle"} onClick={() => void send()}>
          Send a new code
        </Button>
      ) : (
        <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-sm text-muted-foreground">
          <p aria-live={note ? "polite" : "off"}>
            {note || (isFull ? "" : isWaiting ? `Send another in ${String(left)}s` : "Nothing yet? Look in spam too.")}
          </p>
          {stage === "in" || isWaiting || isFull ? null : (
            <button
              type="button"
              disabled={isSending || stage === "checking"}
              onClick={() => void send()}
              className="min-h-11 cursor-pointer rounded-lg px-1 text-foreground underline decoration-border underline-offset-4 outline-offset-2 transition-colors hover:decoration-current focus-visible:outline-2 disabled:cursor-default disabled:opacity-50"
            >
              {isSending ? "Sending" : "Send a new code"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
