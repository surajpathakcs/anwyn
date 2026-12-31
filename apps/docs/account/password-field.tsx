"use client";

import { useState, type Ref } from "react";
import { Input } from "anwyn/input";
import "anwyn/input.css";
import { lengthOf, passwordProblem, shortest } from "./password";

/** Tells a password manager whose password this is, where the address isn't a field of its own. Nobody else meets it. */
export function Username({ email }: { email: string }) {
  return <input hidden type="email" name="username" autoComplete="username" value={email} readOnly />;
}

interface NewPasswordProps {
  email: string;
  /** From the form: what was wrong when it was sent. */
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

/** Where someone chooses a password. It says how far there is to go, and ticks when it will do. Its name is "password". */
export function NewPassword({ email, error, ref }: NewPasswordProps) {
  const [password, setPassword] = useState("");
  const left = shortest - lengthOf(password);
  const hint =
    password === "" || left <= 0
      ? `${String(shortest)} characters or more. A few words do well.`
      : `${String(left)} more to go`;

  return (
    <Input
      ref={ref}
      label="New password"
      name="password"
      type="password"
      autoComplete="new-password"
      autoCapitalize="off"
      spellCheck={false}
      required
      value={password}
      onChange={(event) => setPassword(event.currentTarget.value)}
      valid={passwordProblem(password, email) === null}
      hint={hint}
      error={error}
    />
  );
}
