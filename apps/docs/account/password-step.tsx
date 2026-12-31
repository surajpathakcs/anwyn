"use client";

import { useEffect, useRef, useState } from "react";
import { Alert } from "anwyn/alert";
import { Button } from "anwyn/button";
import { Input } from "anwyn/input";
import "anwyn/alert.css";
import "anwyn/button.css";
import "anwyn/input.css";
import { api } from "./api";
import { Username } from "./password-field";
import { useAccount } from "./session";
import type { Session } from "./types";

/** A quiet button that reads as part of the text around it. */
export const quiet =
  "min-h-11 cursor-pointer rounded-lg px-1 text-foreground underline decoration-border underline-offset-4 outline-offset-2 transition-colors hover:decoration-current focus-visible:outline-2 disabled:cursor-default disabled:opacity-50";

interface PasswordStepProps {
  email: string;
  onEmail?: (email: string) => void;
  /** We know who it is, so only the password is asked for. */
  isFixed?: boolean;
  onDone: (session: Session) => void;
  /** They'd rather have a code. */
  onCode: () => void;
  /** Without it, a code is the way out for someone who has forgotten. */
  onForgot?: () => void;
}

/** Signs in with a password: a plain form that password managers know how to fill. */
export function PasswordStep({ email, onEmail, isFixed = false, onDone, onCode, onForgot }: PasswordStepProps) {
  const { ask } = useAccount();
  const emailField = useRef<HTMLInputElement>(null);
  const passwordField = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [stage, setStage] = useState<"typing" | "checking" | "in">("typing");

  useEffect(() => {
    const first = emailField.current?.value === "" ? emailField.current : passwordField.current;
    first?.focus({ preventScroll: true });
  }, []);

  const check = async () => {
    if (stage !== "typing") return;
    // Read from the fields: some password managers fill them without telling anyone.
    const typed = emailField.current?.value.trim() ?? email;
    const secret = passwordField.current?.value ?? password;
    const missing = {
      email: typed ? undefined : "Please type your email address",
      password: secret ? undefined : "Please type your password",
    };
    setErrors(missing);
    setProblem(null);
    if (missing.email ?? missing.password) {
      (missing.email ? emailField : passwordField).current?.focus();
      return;
    }
    setStage("checking");
    const answer = await ask(() => api.checkPassword({ email: typed, password: secret }));
    if (answer.ok) {
      setStage("in");
      onDone(answer.data);
      return;
    }
    setStage("typing");
    if (answer.errors) {
      setErrors(answer.errors);
      passwordField.current?.focus();
      passwordField.current?.select();
    } else setProblem(answer.message ?? "That didn't work. Try again, or use a code.");
  };

  return (
    <form
      method="post"
      noValidate
      aria-label="Sign in with a password"
      onSubmit={(event) => {
        event.preventDefault();
        void check();
      }}
    >
      {isFixed ? (
        <Username email={email} />
      ) : (
        <Input
          ref={emailField}
          className="mb-4"
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          value={email}
          error={errors.email}
          onChange={(event) => {
            onEmail?.(event.currentTarget.value);
            setErrors({});
          }}
        />
      )}
      <Input
        ref={passwordField}
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        value={password}
        error={errors.password}
        onChange={(event) => {
          setPassword(event.currentTarget.value);
          setErrors({});
        }}
      />
      {problem ? (
        <Alert tone="bad" className="mt-4">
          {problem}
        </Alert>
      ) : null}
      <Button type="submit" className="mt-4 w-full" status={stage === "typing" ? "idle" : "busy"}>
        Sign in
      </Button>
      <div className="-mx-1 mt-3 flex flex-wrap justify-between gap-x-4 text-sm">
        <button type="button" className={quiet} onClick={onCode}>
          {isFixed ? "Email me a code instead" : "Use a code instead"}
        </button>
        {onForgot ? (
          <button type="button" className={quiet} onClick={onForgot}>
            I&apos;ve forgotten it
          </button>
        ) : null}
      </div>
    </form>
  );
}
