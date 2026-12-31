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
import { AskReset } from "./ask-reset";
import { base, product, ways } from "./base";
import { CodeStep } from "./code-step";
import { signInFor, whereNext } from "./next";
import { OtherWays, type Way } from "./other-ways";
import { PasswordStep, quiet } from "./password-step";
import { useAccount } from "./session";
import { rise, Stage, Title } from "./stage";
import { StartsFresh } from "./starts-fresh";

/** One door for everyone: an address we know signs in, and a new one makes an account. */
export function Start() {
  return (
    <StartsFresh>
      <Door />
    </StartsFresh>
  );
}

function Door() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("invite");
  const next = whereNext(params.get("next"));
  const { session, failed, put, ask } = useAccount();
  const field = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  /** Seconds until another code, once one has been sent. */
  const [again, setAgain] = useState<number | null>(null);
  /** What they do with their address: get a code, type a password, or ask for a link to choose another. */
  const [way, setWay] = useState<"code" | "password" | "forgot">("code");
  const [busy, setBusy] = useState<Way | "email" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** They came in through here, so what they see stays until the next page does. */
  const [isEntering, setEntering] = useState(false);

  useEffect(() => {
    if (!session) return;
    if (token) router.replace(`${base}/join?invite=${encodeURIComponent(token)}`);
    else router.replace(session.company ? next : `${base}/welcome`);
  }, [session, token, next, router]);

  const goWith = async (way: Way) => {
    setBusy(way);
    setProblem(null);
    // Back to this page, which knows where they were going.
    const back = token ? `${base}?invite=${encodeURIComponent(token)}` : signInFor(next);
    const answer = await ask(() => api.continueWith({ way, back }));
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

  const backToCode = () => {
    setAgain(null);
    setWay("code");
    requestAnimationFrame(() => field.current?.focus());
  };

  // Someone who is signed in already is on their way, so there's nothing to show them.
  const isShown = isEntering || again !== null || session === null || (session === undefined && failed);

  return (
    <Stage>
      <div className="lg:min-h-[27rem]">
        {!isShown ? null : way === "password" ? (
          <div key="password" className={rise}>
            <Title text="New here? Start with a code, and choose a password later if you'd like one.">
              Sign in with a password
            </Title>
            <div className="mt-9">
              <PasswordStep
                email={email}
                onEmail={setEmail}
                onDone={(session) => {
                  setEntering(true);
                  put(session);
                }}
                onCode={backToCode}
                onForgot={() => setWay("forgot")}
              />
            </div>
          </div>
        ) : way === "forgot" ? (
          <AskReset key="forgot" email={email} onEmail={setEmail} onBack={() => setWay("password")} />
        ) : again === null ? (
          <div key="email" className={rise}>
            <Title text={token ? "Then you can join the team." : "Sign in, or make an account. It's the same door."}>
              {token ? "First, who are you?" : `Welcome to ${product.name}`}
            </Title>
            <OtherWays busy={busy} onWay={(way) => void goWith(way)} />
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
                {ways.password ? "We'll email you a code." : "We'll email you a code. There's no password to remember."}
              </p>
            )}
            {ways.password ? (
              <button
                type="button"
                className={`${quiet} -mx-1 mt-1 text-sm`}
                disabled={busy !== null}
                onClick={() => {
                  setProblem(null);
                  setError(null);
                  setWay("password");
                }}
              >
                Use a password instead
              </button>
            ) : null}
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
            <Button variant="plain" className="mt-4 w-full" onClick={backToCode}>
              Use another address
            </Button>
          </div>
        )}
      </div>
    </Stage>
  );
}
