"use client";

import { useState, type SyntheticEvent } from "react";
import { CodeInput, Input } from "anwyn/input";
import "anwyn/input.css";

const envelope = (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
    <rect x="2.5" y="4" width="15" height="12" rx="2.5" />
    <path d="m3.5 6 6.5 5 6.5-5" strokeLinecap="round" />
  </svg>
);

const isAddress = (text: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

function addressError(text: string): string | null {
  if (!text) return "We need this to send you the ferry times.";
  return isAddress(text) ? null : "That address looks unfinished.";
}

export function BookingDemo() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);

  const submit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const wrongEmail = addressError(email);
    const wrongPassword = password.length < 8 ? "A little longer: eight characters or more." : null;
    setEmailError(wrongEmail);
    setPasswordError(wrongPassword);
    setBooked(!wrongEmail && !wrongPassword);
  };

  return (
    <form noValidate onSubmit={submit} className="mx-auto mt-12 grid max-w-md gap-4">
      <h2 className="text-3xl font-medium tracking-[-0.03em] text-balance">Your stay at the last house</h2>
      <p className="mb-3 text-muted">Two nights in the room over the boat shed, from Friday.</p>
      <Input label="Name for your door" name="name" autoComplete="name" maxLength={24} hint="We paint it on a slate." />
      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        icon={envelope}
        value={email}
        valid={isAddress(email)}
        error={emailError}
        onChange={(event) => {
          setEmail(event.target.value);
          setEmailError(null);
        }}
        onBlur={() => setEmailError(email ? addressError(email) : null)}
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="Eight characters or more."
        value={password}
        error={passwordError}
        onChange={(event) => {
          setPassword(event.target.value);
          setPasswordError(null);
        }}
      />
      <button
        type="submit"
        className="mt-2 h-14 cursor-pointer rounded-[0.875rem] bg-foreground font-medium text-background focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-foreground"
      >
        Book the room
      </button>
      <p role="status" className="min-h-6 text-center text-sm text-muted">
        {booked ? "It's yours. We'll leave the lamp on." : null}
      </p>
    </form>
  );
}

export function CodeDemo() {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const right = code === "482913";

  return (
    <div className="mx-auto mt-6 max-w-md">
      <CodeInput
        label="The code for the front door"
        value={code}
        error={error}
        onValueChange={(next) => {
          setCode(next);
          setError(null);
        }}
        onComplete={(whole) => setError(whole === "482913" ? null : "The door doesn't know that one. Try 482913.")}
      />
      <p role="status" className="mt-3 min-h-6 text-sm text-muted">
        {right ? "Open. Mind the step." : null}
      </p>
    </div>
  );
}
