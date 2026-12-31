"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { base, inside } from "./base";
import { planOf, trialDays } from "./plans";
import { useAccount } from "./session";
import { rise, Stage, Title } from "./stage";
import { StartsFresh } from "./starts-fresh";
import type { Session } from "./types";
import { CompanyStep, InviteStep, NameStep, PlanStep, type Draft } from "./welcome-steps";
import { WorkspaceCard } from "./workspace-card";

const last = 4;
/** Where they've got to, once there's a company. Without it they aren't new here. */
const KEY = "account-welcome";
interface Kept {
  step: number;
  draft: Draft;
}

function readKept(): Kept | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Kept | null;
  } catch {
    return null;
  }
}
function keep(kept: Kept | null): void {
  try {
    if (kept) sessionStorage.setItem(KEY, JSON.stringify(kept));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Private windows may refuse. Then a refresh goes straight in.
  }
}

/** "isla.reid@farland.com" as "Isla Reid". */
const nameOf = (email: string): string =>
  email
    .split("@")[0]
    .split(/[._+-]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");

/** The first steps: who you are, where you work, who's joining and what it costs. */
export function Welcome() {
  return (
    <StartsFresh>
      <Guide />
    </StartsFresh>
  );
}

function Guide() {
  const { session, failed, again } = useAccount();
  const router = useRouter();
  useEffect(() => {
    if (session === null) router.replace(base);
  }, [session, router]);

  if (session) return <Steps session={session} />;
  return (
    <Stage picture={<WorkspaceCard company="" name="" use="" people={[]} plan="" isReady={false} />}>
      {failed ? (
        <>
          <Title text="It may be your connection, or us. Nothing is lost.">This didn&apos;t load</Title>
          <Button className="mt-8" onClick={again}>
            Try again
          </Button>
        </>
      ) : null}
    </Stage>
  );
}

function start({ user, company }: Session): Kept {
  const kept = readKept();
  const draft: Draft = {
    size: "2-10",
    use: "",
    emails: [],
    invited: [],
    role: "member",
    plan: "trial",
    ...kept?.draft,
    name: user.name || kept?.draft.name || "",
    company: company?.name ?? kept?.draft.company ?? "",
  };
  if (!company) return { step: user.name ? 1 : 0, draft };
  // -1: they were here before today, and have nothing to do on this page.
  return { step: kept ? Math.max(2, kept.step) : -1, draft };
}

function Steps({ session }: { session: Session }) {
  const router = useRouter();
  const [{ step, draft }, setNow] = useState(() => start(session));
  const heading = useRef<HTMLDivElement>(null);
  const isReady = step === last;

  useEffect(() => {
    if (step < 0) router.replace(inside);
    else keep({ step, draft });
  }, [step, draft, router]);
  useEffect(() => {
    if (step === last) heading.current?.focus({ preventScroll: true });
  }, [step]);

  const change = (part: Partial<Draft>) => setNow((now) => ({ ...now, draft: { ...now.draft, ...part } }));
  const go = (to: number) => setNow((now) => ({ ...now, step: to }));
  const common = { draft, change, next: () => go(step + 1) };

  const people = [...draft.invited, ...draft.emails].map((email) => ({ id: email, name: nameOf(email) }));
  const plan =
    step < 3 ? "" : draft.plan === "trial" ? `Free for ${String(trialDays)} days` : `${planOf(draft.plan).name} plan`;
  const card = <WorkspaceCard {...draft} people={people} plan={plan} isReady={isReady} />;
  // A company is made once: from the invites on, there's no way back to making it.
  const canGoBack = step === 1 || step === 3;

  if (step < 0) return <Stage picture={card}>{null}</Stage>;
  return (
    <Stage
      picture={card}
      aside={
        canGoBack ? (
          <Button variant="plain" onClick={() => go(step - 1)}>
            Back
          </Button>
        ) : null
      }
    >
      <div
        role="progressbar"
        aria-label="First steps"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={step}
        aria-valuetext={isReady ? "Done" : `Step ${String(step + 1)} of ${String(last)}`}
        className={`mb-8 h-0.5 overflow-hidden rounded-full bg-border transition-opacity duration-600 ${isReady ? "opacity-0" : ""}`}
      >
        <div
          className="h-full origin-left rounded-full bg-foreground transition-[scale] duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
          style={{ scale: `${String((step + 1) / last)} 1` }}
        />
      </div>
      {step === 0 ? <NameStep key="name" {...common} /> : null}
      {step === 1 ? <CompanyStep key="company" {...common} /> : null}
      {step === 2 ? <InviteStep key="invite" {...common} /> : null}
      {step === 3 ? (
        <PlanStep
          key="plan"
          {...common}
          leave={(to) => {
            keep(null);
            if (to.startsWith("/")) router.push(to);
            else window.location.assign(to);
          }}
        />
      ) : null}
      {isReady ? (
        <div key="ready" ref={heading} tabIndex={-1} className={`outline-none ${rise}`}>
          <Title
            text={
              draft.invited.length > 0
                ? `We've written to ${draft.invited.length === 1 ? nameOf(draft.invited[0]) : `${String(draft.invited.length)} people`}. They'll show up as they join.`
                : "You can invite people whenever you're ready."
            }
          >
            {draft.company} is ready
          </Title>
          <div className="mt-8 lg:hidden">{card}</div>
          <Button
            className="mt-8 w-full"
            onClick={() => {
              keep(null);
              router.push(inside);
            }}
          >
            Open {draft.company}
          </Button>
        </div>
      ) : null}
    </Stage>
  );
}
