"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert } from "anwyn/alert";
import { Avatar } from "anwyn/avatar";
import { Button } from "anwyn/button";
import "anwyn/alert.css";
import "anwyn/avatar.css";
import "anwyn/button.css";
import { api } from "./api";
import { base, inside, product } from "./base";
import { roleName, roles } from "./plans";
import { useAccount } from "./session";
import { rise, Stage, Title } from "./stage";
import { StartsFresh } from "./starts-fresh";
import type { Invitation } from "./types";

/** The invitation itself, lying on the photograph, or over the words on a phone. */
function Card({ invitation, name }: { invitation: Invitation; name: string }) {
  return (
    <div className="w-full max-w-sm rounded-3xl bg-background p-7 text-foreground shadow-[0_2px_6px_rgb(0_0_0/0.08),0_32px_64px_-24px_rgb(0_0_0/0.45)] sm:p-9">
      <div className="flex items-center gap-3">
        <Avatar name={invitation.by} />
        <span className="leading-tight">
          <span className="block font-medium">{invitation.by}</span>
          <span className="text-sm text-muted-foreground">would like you to join</span>
        </span>
      </div>
      <p className="mt-12 text-4xl font-medium tracking-[-0.045em] break-words sm:mt-16 sm:text-5xl">
        {invitation.company}
      </p>
      <p className="mt-6 flex justify-between gap-4 border-t border-border pt-5 text-sm">
        <span className="min-w-0 truncate text-muted-foreground">{name ? `For ${name}` : "For you"}</span>
        <span>{roleName(invitation.role)}</span>
      </p>
    </div>
  );
}

function Say({ title, text, children }: { title: ReactNode; text: ReactNode; children?: ReactNode }) {
  return (
    <div className={rise}>
      <Title text={text}>{title}</Title>
      {children ? <div className="mt-9 grid gap-3">{children}</div> : null}
    </div>
  );
}

/** What an invite's link opens. */
export function Join() {
  return (
    <StartsFresh>
      <Opened />
    </StartsFresh>
  );
}

function Opened() {
  const router = useRouter();
  const token = useSearchParams().get("invite") ?? "";
  const { session, failed, again, put, ask } = useAccount();
  /** Null for a link that never was, undefined until we know. */
  const [found, setFound] = useState<Invitation | null | undefined>(undefined);
  const [isLost, setLost] = useState(false);
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState<"accept" | "switch" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    api.getInvitation({ token }).then(
      (invitation) => {
        if (!current) return;
        setFound(invitation);
        setLost(false);
      },
      () => {
        if (current) setLost(true);
      },
    );
    return () => {
      current = false;
    };
  }, [token, round]);

  const signIn = `${base}?invite=${encodeURIComponent(token)}`;
  const accept = async () => {
    if (!session) {
      router.push(signIn);
      return;
    }
    setBusy("accept");
    setProblem(null);
    const answer = await ask(() => api.acceptInvitation({ token }));
    if (answer.ok) {
      put(answer.data);
      router.push(inside);
      return;
    }
    setBusy(null);
    if (answer.reason === "expired" || answer.reason === "used") {
      setFound((now) => (now ? { ...now, state: answer.reason === "used" ? "used" : "expired" } : now));
    } else setProblem(answer.message ?? "That didn't go through. Try again.");
  };
  const change = async () => {
    setBusy("switch");
    const answer = await ask(() => api.signOut());
    if (answer.ok) {
      put(null);
      router.push(signIn);
      return;
    }
    setBusy(null);
    setProblem(answer.message ?? "That didn't go through. Try again.");
  };

  const home = (
    <Button href={session ? inside : base} variant="soft">
      {session ? "Go to your account" : `Go to ${product.name}`}
    </Button>
  );
  const isLoading = found === undefined || (session === undefined && !failed);
  // The same page stays put while someone is joining, though the session has changed beneath it.
  const isOthers = Boolean(found?.email && session && busy !== "accept" && found.email !== session.user.email);

  let body: ReactNode;
  if (isLost || (failed && session === undefined)) {
    body = (
      <Say key="lost" title="This didn't load" text="Your invite is safe. It may be your connection, or us.">
        <Button
          onClick={() => {
            setLost(false);
            setRound((n) => n + 1);
            if (failed) again();
          }}
        >
          Try again
        </Button>
      </Say>
    );
  } else if (isLoading) {
    body = (
      <div aria-busy="true">
        <span className="sr-only">Opening your invite</span>
        <div className="h-9 w-4/5 animate-pulse rounded-xl bg-border motion-reduce:animate-none" />
        <div className="mt-3 h-9 w-1/2 animate-pulse rounded-xl bg-border motion-reduce:animate-none" />
      </div>
    );
  } else if (!found) {
    body = (
      <Say
        key="none"
        title="We can't find this invite"
        text="The link may have been cut short on its way. Open it from the email again, or ask for a new one."
      >
        {home}
      </Say>
    );
  } else if (found.state !== "open") {
    body = (
      <Say
        key="shut"
        title={found.state === "used" ? "This invite has been used" : "This invite has run out"}
        text={
          found.state === "used"
            ? `If that was you, you're already in ${found.company}. Sign in to go there.`
            : `Invites last a week. Ask ${found.by} to send another, and it will work straight away.`
        }
      >
        {home}
      </Say>
    );
  } else if (isOthers) {
    body = (
      <Say
        key="others"
        title="This invite is for someone else"
        text={
          <>
            It was sent to <span className="break-words text-foreground">{found.email}</span>, and you&apos;re signed in
            as <span className="break-words text-foreground">{session?.user.email}</span>.
          </>
        }
      >
        <Button status={busy === "switch" ? "busy" : "idle"} onClick={() => void change()}>
          Switch account
        </Button>
        {home}
      </Say>
    );
  } else {
    body = (
      <div key="open" className={rise}>
        <div className="mb-10 lg:hidden">
          <Card invitation={found} name={session?.user.name ?? found.email} />
        </div>
        <Title text="You'll share their invoices and their team. Your own account stays yours.">
          {found.by} invited you to {found.company}
        </Title>
        <dl className="mt-8 border-y border-border py-4">
          <dt className="font-medium">{roleName(found.role)}</dt>
          <dd className="mt-1 text-muted-foreground">{roles.find(({ id }) => id === found.role)?.can}</dd>
        </dl>
        <Button className="mt-8 w-full" status={busy === "accept" ? "busy" : "idle"} onClick={() => void accept()}>
          {session ? `Join ${found.company}` : "Accept and sign in"}
        </Button>
        {problem ? null : (
          <p className="mt-4 text-center text-sm break-words text-muted-foreground">
            {session ? `As ${session.user.email}` : "New here? This makes your account too."}
          </p>
        )}
      </div>
    );
  }

  const isOpen = !isLoading && found?.state === "open" && !isOthers && !isLost;
  return (
    <Stage
      picture={
        isOpen ? (
          <div className={`${rise} grid w-full place-items-center`}>
            <Card invitation={found} name={session?.user.name ?? found.email} />
          </div>
        ) : null
      }
    >
      {body}
      {problem ? (
        <Alert tone="bad" className="mt-4">
          {problem}
        </Alert>
      ) : null}
    </Stage>
  );
}
