"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert } from "anwyn/alert";
import { Button } from "anwyn/button";
import { Input } from "anwyn/input";
import "anwyn/alert.css";
import "anwyn/button.css";
import "anwyn/input.css";
import { api } from "./api";
import { base, inside, product } from "./base";
import { CodeStep } from "./code-step";
import { useAccount } from "./session";
import { rise, Stage, Title } from "./stage";

const googleMark = (
  <svg viewBox="0 0 18 18" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
    />
    <path
      fill="#34A853"
      d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
    />
    <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z" />
    <path
      fill="#EA4335"
      d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
    />
  </svg>
);
const keyMark = (
  <svg
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="6" cy="6.500" r="3.250" />
    <path d="M8.400 8.800 15 15.400M12.300 12.700l1.700-1.700" />
  </svg>
);

type Way = "google" | "passkey";

/** One door for everyone: an address we know signs in, and a new one makes an account. */
export function Start() {
  const router = useRouter();
  const token = useSearchParams().get("invite");
  const { session, failed, put, ask } = useAccount();
  const field = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  /** Seconds until another code, once one has been sent. */
  const [again, setAgain] = useState<number | null>(null);
  const [busy, setBusy] = useState<Way | "email" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** They came in through here, so what they see stays until the next page does. */
  const [isEntering, setEntering] = useState(false);

  useEffect(() => {
    if (!session) return;
    if (token) router.replace(`${base}/join?invite=${encodeURIComponent(token)}`);
    else router.replace(session.company ? inside : `${base}/welcome`);
  }, [session, token, router]);

  const goWith = async (way: Way) => {
    setBusy(way);
    setProblem(null);
    const answer = await ask(() => api.continueWith({ way }));
    if (answer.ok && answer.data.to) {
      window.location.assign(answer.data.to);
      return;
    }
    const found = answer.ok ? await api.getSession().catch(() => null) : null;
    if (found) {
      setEntering(true);
      put(found);
      return;
    }
    setBusy(null);
    setProblem((!answer.ok && answer.message) || "That didn't go through. Try again, or use your email.");
  };

  const send = async () => {
    setProblem(null);
    if (!email.trim()) {
      setError("Please type your email address");
      field.current?.focus();
      return;
    }
    setBusy("email");
    const answer = await ask(() => api.sendCode({ email }));
    setBusy(null);
    if (answer.ok) {
      setAgain(answer.data.again);
      return;
    }
    if (answer.errors?.email) {
      setError(answer.errors.email);
      field.current?.focus();
    } else setProblem(answer.message ?? "The code couldn't be sent. Try again.");
  };

  // Someone who is signed in already is on their way, so there's nothing to show them.
  const isShown = isEntering || again !== null || session === null || (session === undefined && failed);

  return (
    <Stage>
      <div className="lg:min-h-[27rem]">
        {!isShown ? null : again === null ? (
          <div key="email" className={rise}>
            <Title text={token ? "Then you can join the team." : "Sign in, or make an account. It's the same door."}>
              {token ? "First, who are you?" : `Welcome to ${product.name}`}
            </Title>
            <div className="mt-9 grid gap-3">
              <Button
                variant="soft"
                className="w-full"
                disabled={busy !== null && busy !== "google"}
                status={busy === "google" ? "busy" : "idle"}
                onClick={() => void goWith("google")}
              >
                {googleMark} Continue with Google
              </Button>
              <Button
                variant="soft"
                className="w-full"
                disabled={busy !== null && busy !== "passkey"}
                status={busy === "passkey" ? "busy" : "idle"}
                onClick={() => void goWith("passkey")}
              >
                {keyMark} Use a passkey
              </Button>
            </div>
            <div className="my-6 flex items-center gap-4 text-sm text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                if (busy === null) void send();
              }}
            >
              <Input
                ref={field}
                label="Email"
                name="email"
                type="email"
                autoComplete="email webauthn"
                value={email}
                error={error}
                onChange={(event) => {
                  setEmail(event.currentTarget.value);
                  setError(null);
                }}
              />
              <Button
                type="submit"
                className="mt-4 w-full"
                disabled={busy !== null && busy !== "email"}
                status={busy === "email" ? "busy" : "idle"}
              >
                Continue
              </Button>
            </form>
            {problem ? (
              <Alert tone="bad" className="mt-4">
                {problem}
              </Alert>
            ) : (
              <p className="mt-5 text-sm leading-6 text-muted-foreground">
                We&apos;ll email you a code. There&apos;s no password to remember.
              </p>
            )}
          </div>
        ) : (
          <div key="code" className={rise}>
            <Title
              text={
                <>
                  We sent a code to <span className="break-words text-foreground">{email.trim()}</span>. It works for
                  ten minutes.
                </>
              }
            >
              Look in your email
            </Title>
            <div className="mt-9">
              <CodeStep email={email.trim()} again={again} onDone={put} />
            </div>
            <Button
              variant="plain"
              className="mt-4 w-full"
              onClick={() => {
                setAgain(null);
                requestAnimationFrame(() => field.current?.focus());
              }}
            >
              Use another address
            </Button>
          </div>
        )}
      </div>
    </Stage>
  );
}
