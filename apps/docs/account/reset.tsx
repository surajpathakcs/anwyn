"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "anwyn/button";
import { Confirmer } from "anwyn/confirm";
import { Form, FormButton } from "anwyn/form";
import { Toaster } from "anwyn/toast";
import "anwyn/button.css";
import "anwyn/confirm.css";
import "anwyn/form.css";
import "anwyn/toast.css";
import { api } from "./api";
import { AskReset } from "./ask-reset";
import { base, inside, product, ways } from "./base";
import { Passkeys } from "./passkeys";
import { passwordProblem } from "./password";
import { NewPassword, Username } from "./password-field";
import { useAccount } from "./session";
import { rise, Stage, Title } from "./stage";
import { StartsFresh } from "./starts-fresh";
import type { Session } from "./types";

type Shut = "expired" | "used" | "broken";
type Now =
  | { at: "opening" }
  | { at: "lost" }
  | { at: "ask" }
  | { at: "shut"; why: Shut }
  | { at: "choose"; email: string }
  | { at: "done"; session: Session };

const shut: Record<Shut, { title: string; text: string }> = {
  expired: {
    title: "This link doesn't work any more",
    text: "Each one works once, for half an hour. A new one takes a moment.",
  },
  used: {
    title: "This link has been used",
    text: "If that was you, your new password is ready. If it wasn't, choose another now.",
  },
  broken: {
    title: "We can't read this link",
    text: "It may have been cut short on its way. Open it from the email again, or ask for a new one.",
  },
};
const whyOf = (reason?: string): Shut => (reason === "expired" || reason === "used" ? reason : "broken");

/** What the link in the email opens. Without one, it's where to ask for it. */
export function Reset() {
  return (
    <StartsFresh>
      <Choose />
    </StartsFresh>
  );
}

function Choose() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const { put, ask } = useAccount();
  const [now, setNow] = useState<Now>({ at: token === null ? "ask" : "opening" });
  const [round, setRound] = useState(0);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const heading = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  // No passwords here, so there's nothing to choose.
  useEffect(() => {
    if (!ways.password) router.replace(base);
  }, [router]);
  useEffect(() => {
    if (token === null || !ways.password) return;
    let current = true;
    api.openReset({ token }).then(
      (answer) => {
        if (!current) return;
        setNow(answer.ok ? { at: "choose", email: answer.data.email } : { at: "shut", why: whyOf(answer.reason) });
      },
      () => {
        if (current) setNow({ at: "lost" });
      },
    );
    return () => {
      current = false;
    };
  }, [token, round]);
  useEffect(() => {
    if (now.at === "done" || now.at === "shut") heading.current?.focus({ preventScroll: true });
    if (now.at === "choose") field.current?.focus({ preventScroll: true });
  }, [now.at]);

  const signIn = () => router.push(base);
  const say = (title: string, text: ReactNode, actions: ReactNode) => (
    <div key={title} className={rise}>
      <div ref={heading} tabIndex={-1} className="outline-none">
        <Title text={text}>{title}</Title>
      </div>
      <div className="mt-9 grid gap-3">{actions}</div>
    </div>
  );

  let body: ReactNode;
  if (!ways.password) body = null;
  else if (now.at === "ask") body = <AskReset email={email} onEmail={setEmail} onBack={signIn} />;
  else if (now.at === "opening") {
    body = (
      <div aria-busy="true">
        <span className="sr-only">Opening your link</span>
        <div className="h-9 w-4/5 animate-pulse rounded-xl bg-border motion-reduce:animate-none" />
        <div className="mt-3 h-9 w-1/2 animate-pulse rounded-xl bg-border motion-reduce:animate-none" />
      </div>
    );
  } else if (now.at === "lost") {
    body = say(
      "This didn't load",
      "Your link is safe. It may be your connection, or us.",
      <Button
        onClick={() => {
          setNow({ at: "opening" });
          setRound((n) => n + 1);
        }}
      >
        Try again
      </Button>,
    );
  } else if (now.at === "shut") {
    body = say(
      shut[now.why].title,
      shut[now.why].text,
      <>
        <Button onClick={() => setNow({ at: "ask" })}>Send a new link</Button>
        <Button variant="soft" onClick={signIn}>
          Go to sign in
        </Button>
      </>,
    );
  } else if (now.at === "done") {
    const { session } = now;
    body = say(
      "Your password is changed",
      "You're signed in here, and signed out everywhere else. We've emailed you to say so.",
      // The link stays out of the way back: it has done its work.
      <>
        <Button onClick={() => router.replace(session.company ? inside : `${base}/welcome`)}>
          Go to {product.name}
        </Button>
        {/* A new password doesn't touch these. If someone else got in, one of them may be theirs. */}
        {ways.passkey ? (
          <div className="mt-6 empty:hidden">
            <Passkeys title="Your passkeys still work. If you don't know one of these, remove it." />
          </div>
        ) : null}
      </>,
    );
  } else {
    const { email: whose } = now;
    body = (
      <div key="choose" className={rise}>
        <Title
          text={
            <>
              For <span className="break-words text-foreground">{whose}</span>. It signs out your other devices.
            </>
          }
        >
          Choose a new password
        </Title>
        <Form
          className="mt-9"
          method="post"
          aria-label="Choose a new password"
          labels={message ? { failed: message } : undefined}
          check={(data) => ({ password: passwordProblem(String(data.get("password")), whose) ?? undefined })}
          onSubmit={async (data) => {
            const password = String(data.get("password"));
            const answer = await ask(() => api.resetPassword({ token: token ?? "", password }));
            if (answer.ok) {
              put(answer.data);
              setNow({ at: "done", session: answer.data });
            } else if (answer.errors) return answer.errors;
            else if (answer.reason === "expired" || answer.reason === "used") {
              setNow({ at: "shut", why: answer.reason });
            } else {
              setMessage(answer.message ?? "Your password wasn't saved. Try again.");
              throw new Error("Not saved");
            }
          }}
        >
          {({ errors }) => (
            <>
              <Username email={whose} />
              <NewPassword ref={field} email={whose} error={errors.password} />
              <FormButton className="w-full">Save and sign in</FormButton>
            </>
          )}
        </Form>
      </div>
    );
  }

  return (
    <Stage>
      <div className="lg:min-h-[27rem]">{body}</div>
      <Confirmer />
      <Toaster />
    </Stage>
  );
}
