"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert } from "anwyn/alert";
import { Badge } from "anwyn/badge";
import { Button } from "anwyn/button";
import { Counter } from "anwyn/counter";
import { ToggleGroup } from "anwyn/toggle-group";
import "anwyn/alert.css";
import "anwyn/badge.css";
import "anwyn/button.css";
import "anwyn/counter.css";
import "anwyn/toggle-group.css";
import { api } from "./api";
import { base, product } from "./base";
import { money, plans, priceOf, trialDays, type Plan } from "./plans";
import { useAccount } from "./session";
import { rise } from "./stage";
import type { Billing, Every, PlanId, Team } from "./types";

const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;

const Tick = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-1 size-4 flex-none text-muted-foreground">
    <path
      d="m3.5 8.5 3 3 6-7"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface CardProps {
  plan: Plan;
  every: Every;
  /** People and open invites. */
  taken: number;
  isCurrent: boolean;
  isTrial: boolean;
  /** How often it's paid for now. */
  paysEvery: Every | undefined;
  busy: PlanId | null;
  onChoose: () => void;
}

function PlanCard({ plan, every, taken, isCurrent, isTrial, paysEvery, busy, onChoose }: CardProps) {
  const isSmall = plan.seats < taken;
  const isPaid = isCurrent && !isTrial && paysEvery === every;
  return (
    <li
      className={`flex flex-col rounded-3xl border p-6 transition-[border-color] duration-600 sm:p-7 ${
        isCurrent ? "border-foreground" : "border-border"
      }`}
    >
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h2 className="text-lg font-medium">{plan.name}</h2>
        {isCurrent ? <Badge>{isTrial ? "On trial" : "Your plan"}</Badge> : null}
      </div>
      <p className="mt-1 text-muted-foreground">{plan.blurb}</p>
      <p className="mt-8 flex items-baseline gap-2">
        <Counter
          className="text-5xl font-medium tracking-[-0.045em] tabular-nums"
          value={priceOf(plan.id, every) / 100}
          format={pounds}
          locale="en-GB"
        />
        <span className="text-muted-foreground">a {every}</span>
      </p>
      <p className="mt-2 text-sm text-muted-foreground tabular-nums">
        {every === "year"
          ? `${money(plan.price * 2)} less than paying by the month`
          : `${money(plan.price * 10)} if you pay for a year`}
      </p>
      <ul className="mt-8 mb-8 grid gap-3 leading-6">
        {[plan.seats === 1 ? "1 person" : `Up to ${String(plan.seats)} people`, ...plan.points].map((point) => (
          <li key={point} className="flex gap-3">
            <Tick />
            {point}
          </li>
        ))}
      </ul>
      <div className="mt-auto">
        <Button
          className="w-full"
          variant={isSmall || isPaid || (!isCurrent && plan.id !== "team") ? "soft" : "solid"}
          disabled={isSmall || isPaid || (busy !== null && busy !== plan.id)}
          status={busy === plan.id ? "busy" : "idle"}
          onClick={onChoose}
        >
          {isPaid
            ? "You’re on this plan"
            : isCurrent && !isTrial
              ? `Pay by the ${every}`
              : isTrial && isCurrent
                ? `Keep ${plan.name}`
                : `Choose ${plan.name}`}
        </Button>
        <p className="mt-3 min-h-5 text-center text-sm text-muted-foreground">
          {isSmall ? `Room for ${String(plan.seats)}, and you are ${String(taken)}` : ""}
        </p>
      </div>
    </li>
  );
}

/** Three plans side by side. Choosing one goes to the payment page, or straight back if there's a card already. */
export function PlanPicker() {
  const { session, ask } = useAccount();
  const router = useRouter();
  const [billing, setBilling] = useState<Billing | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [picked, setPicked] = useState<Every | null>(null);
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [problem, setProblem] = useState("");
  const isIn = Boolean(session);

  useEffect(() => {
    if (!isIn) return;
    let current = true;
    void Promise.all([ask(() => api.getBilling()), ask(() => api.getTeam())]).then(([bill, people]) => {
      if (!current) return;
      if (bill.ok) setBilling(bill.data);
      if (people.ok) setTeam(people.data);
      if (!bill.ok) setProblem(bill.message ?? "Your plan didn't load, so it isn't marked here.");
    });
    return () => {
      current = false;
    };
  }, [ask, isIn]);

  const every = picked ?? billing?.every ?? "month";
  const taken = team ? team.members.length + team.invites.length : 1;

  const choose = async (plan: PlanId) => {
    if (!session) {
      router.push(base);
      return;
    }
    setBusy(plan);
    setProblem("");
    const answer = await ask(() => api.changePlan({ plan, every }));
    if (!answer.ok) {
      setBusy(null);
      setProblem(answer.message ?? "That plan couldn't be chosen. Nothing has changed.");
      return;
    }
    const { to } = answer.data;
    if (to?.startsWith("http")) window.location.assign(to);
    else router.push(to ?? `${base}/settings/billing`);
  };

  return (
    <div className="min-h-svh bg-background px-5 py-6 text-foreground sm:px-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex min-h-11 items-center justify-between gap-4">
          <span className="text-lg font-medium tracking-[-0.03em]">{product.name}</span>
          <Link
            href={session?.company ? `${base}/settings/billing` : base}
            className="flex min-h-11 items-center text-muted-foreground transition-colors hover:text-foreground"
          >
            {session?.company ? "Back to billing" : "Back"}
          </Link>
        </div>
        <main className={`pt-14 pb-20 sm:pt-20 ${rise}`}>
          <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
            <div className="max-w-md">
              <h1 className="text-4xl font-medium tracking-[-0.04em] text-balance sm:text-5xl">Choose your plan</h1>
              <p className="mt-4 leading-7 text-pretty text-muted-foreground">
                Every plan starts with {trialDays} days free. Change or stop whenever you like.
              </p>
            </div>
            <div className="grid gap-2">
              <ToggleGroup
                label="How often you pay"
                value={every}
                onValueChange={(value) => setPicked(value as Every)}
                options={[
                  { value: "month", label: "Monthly" },
                  { value: "year", label: "Yearly" },
                ]}
              />
              <p className="text-sm text-muted-foreground">A year costs ten months</p>
            </div>
          </header>
          {problem ? (
            <Alert className="mt-10" tone="bad" title={problem}>
              Nothing has been charged.
            </Alert>
          ) : null}
          <ul className="mt-12 grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                every={every}
                taken={taken}
                isCurrent={billing?.plan === plan.id && billing.status !== "ended"}
                isTrial={billing?.status === "trial"}
                paysEvery={billing?.every}
                busy={busy}
                onChoose={() => void choose(plan.id)}
              />
            ))}
          </ul>
        </main>
      </div>
    </div>
  );
}
