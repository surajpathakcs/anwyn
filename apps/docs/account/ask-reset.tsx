"use client";

import { useEffect, useRef, useState } from "react";
import { Alert } from "anwyn/alert";
import { Button } from "anwyn/button";
import { Input } from "anwyn/input";
import "anwyn/alert.css";
import "anwyn/button.css";
import "anwyn/input.css";
import { api } from "./api";
import { useAccount } from "./session";
import { rise, Title } from "./stage";

interface AskResetProps {
  email: string;
  onEmail: (email: string) => void;
  /** Back to where they sign in. */
  onBack: () => void;
}

/** Someone who has forgotten their password asks for a link. What they see is the same whoever's address it is. */
export function AskReset({ email, onEmail, onBack }: AskResetProps) {
  const { ask } = useAccount();
  const field = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSending, setSending] = useState(false);
  /** Seconds until another can be sent, once one has been. */
  const [left, setLeft] = useState<number | null>(null);
  const isSent = left !== null;
  const isWaiting = left !== null && left > 0;

  useEffect(() => {
    (isSent ? heading : field).current?.focus({ preventScroll: true });
  }, [isSent]);
  useEffect(() => {
    if (!isWaiting) return;
    const timer = setInterval(() => setLeft((now) => Math.max(0, (now ?? 0) - 1)), 1000);
    return () => clearInterval(timer);
  }, [isWaiting]);

  const send = async () => {
    if (isSending) return;
    setProblem(null);
    if (!email.trim()) {
      setError("Please type your email address");
      field.current?.focus();
      return;
    }
    setSending(true);
    const answer = await ask(() => api.sendReset({ email }));
    setSending(false);
    if (answer.ok) {
      setLeft(answer.data.again);
    } else if (answer.errors?.email) {
      setError(answer.errors.email);
      field.current?.focus();
    } else setProblem(answer.message ?? "The link couldn't be sent. Try again.");
  };
  const alert = problem ? (
    <Alert tone="bad" className="mt-4">
      {problem}
    </Alert>
  ) : null;

  if (isSent) {
    return (
      <div key="sent" className={rise}>
        <div ref={heading} tabIndex={-1} className="outline-none">
          <Title
            text={
              <>
                We&apos;ve written to <span className="break-words text-foreground">{email.trim()}</span>. A link works
                once, for half an hour.
              </>
            }
          >
            Look in your email
          </Title>
        </div>
        <p className="mt-6 text-sm leading-6 text-muted-foreground">
          Nothing after a minute? Look in spam, and check the address above for a slip.
        </p>
        {alert}
        <div className="mt-6 grid gap-3">
          <Button
            variant="soft"
            className="w-full tabular-nums"
            disabled={isWaiting}
            status={isSending ? "busy" : "idle"}
            onClick={() => void send()}
          >
            {isWaiting ? `Send another in ${String(left)}s` : "Send another"}
          </Button>
          <Button variant="plain" className="w-full" onClick={onBack}>
            Back to signing in
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div key="ask" className={rise}>
      <Title text="We'll email you a link to choose another.">Forgotten your password?</Title>
      <form
        className="mt-9"
        method="post"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <Input
          ref={field}
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          value={email}
          error={error}
          onChange={(event) => {
            onEmail(event.currentTarget.value);
            setError(null);
          }}
        />
        {alert}
        <Button type="submit" className="mt-4 w-full" status={isSending ? "busy" : "idle"}>
          Email me a link
        </Button>
      </form>
      <Button variant="plain" className="mt-3 w-full" onClick={onBack}>
        Back to signing in
      </Button>
    </div>
  );
}
