"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert } from "anwyn/alert";
import { Badge, type BadgeProps } from "anwyn/badge";
import { Button } from "anwyn/button";
import { Empty } from "anwyn/empty";
import { Progress } from "anwyn/progress";
import { Skeleton } from "anwyn/skeleton";
import { Table, type TableColumn } from "anwyn/table";
import "anwyn/alert.css";
import "anwyn/badge.css";
import "anwyn/button.css";
import "anwyn/empty.css";
import "anwyn/progress.css";
import "anwyn/skeleton.css";
import "anwyn/table.css";
import { api } from "./api";
import { base } from "./base";
import { CancelPlan } from "./cancel-plan";
import { dayText, money, planOf, priceOf } from "./plans";
import { useAccount } from "./session";
import type { Billing, BillingStatus, Invoice, Team } from "./types";

const DAY = 86_400_000;
const daysTo = (day: string): number => Math.max(0, Math.ceil((Date.parse(day) - Date.now()) / DAY));
const inDays = (count: number): string =>
  count === 0 ? "today" : count === 1 ? "tomorrow" : `in ${String(count)} days`;

const states: Record<BillingStatus, { name: string; tone: BadgeProps["tone"] }> = {
  trial: { name: "Free trial", tone: "info" },
  active: { name: "Active", tone: "good" },
  "past-due": { name: "Payment failed", tone: "bad" },
  ending: { name: "Ending", tone: "warn" },
  ended: { name: "Ended", tone: "neutral" },
};
const paid: Record<Invoice["status"], { name: string; tone: BadgeProps["tone"] }> = {
  paid: { name: "Paid", tone: "good" },
  due: { name: "Due", tone: "warn" },
  failed: { name: "Failed", tone: "bad" },
};

const columns: TableColumn<Invoice>[] = [
  { id: "day", header: "Date", cell: ({ day }) => dayText(day) },
  { id: "id", header: "Invoice" },
  { id: "status", header: "Status", cell: ({ status }) => <Badge tone={paid[status].tone}>{paid[status].name}</Badge> },
  { id: "amount", header: "Amount", align: "end", cell: ({ amount }) => money(amount) },
  {
    id: "url",
    header: "Receipt",
    align: "end",
    cell: ({ id, url }) => (
      <a
        href={url}
        aria-label={`Open invoice ${id}`}
        className="underline decoration-border underline-offset-4 transition-colors hover:decoration-current"
      >
        Open
      </a>
    ),
  },
];

/** Something of the right shape, for the skeleton. */
const example: Billing = {
  plan: "team",
  every: "month",
  status: "active",
  until: "2027-01-24",
  card: { brand: "Visa", last4: "4242", expires: "08/29" },
  invoices: [{ id: "F-1042", day: "2026-12-24", amount: 2900, status: "paid", url: "#" }],
};

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-7">
      <div className="mb-5 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h3 className="font-medium">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** What the next date means. */
function whenOf({ status, until, plan, every }: Billing): string {
  const day = dayText(until);
  const price = `${money(priceOf(plan, every))} a ${every}`;
  if (status === "trial") return `Free until ${day}, then ${price}`;
  if (status === "past-due") return `${price}. The last payment didn’t go through.`;
  if (status === "ending") return `Works until ${day}, then stops`;
  if (status === "ended") return `Stopped on ${day}`;
  return `${price}. Next payment on ${day}`;
}

interface Loaded {
  billing: Billing;
  team: Team | null;
}

/** The plan, who is on it, how it's paid for and what has been. */
export function BillingSettings() {
  const { session, ask } = useAccount();
  const router = useRouter();
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const [problem, setProblem] = useState("");
  const [leaving, setLeaving] = useState(false);
  const isIn = Boolean(session);

  useEffect(() => {
    if (!isIn) return;
    let current = true;
    void Promise.all([ask(() => api.getBilling()), ask(() => api.getTeam())]).then(([bill, team]) => {
      if (!current) return;
      setFailed(!bill.ok);
      if (bill.ok) setData({ billing: bill.data, team: team.ok ? team.data : null });
    });
    return () => {
      current = false;
    };
  }, [ask, isIn, round]);

  const put = useCallback((billing: Billing) => setData((now) => (now ? { ...now, billing } : now)), []);
  const canChange = session?.role !== "member";

  const changeCard = async () => {
    setProblem("");
    const answer = await ask(() => api.changeCard());
    if (!answer.ok) setProblem(answer.message ?? "The card page didn't open.");
    else if (answer.data.to.startsWith("http")) window.location.assign(answer.data.to);
    else router.push(answer.data.to);
  };
  const resume = async () => {
    setProblem("");
    const answer = await ask(() => api.resumePlan());
    if (answer.ok) put(answer.data);
    else setProblem(answer.message ?? "That didn't go through. Your plan is as it was.");
  };

  if (failed && !data) {
    return (
      <Empty
        className="my-16"
        live
        picture={null}
        title="Your billing didn’t load"
        text="Nothing has changed. It may be your connection, or us."
        action={
          <Button
            onClick={() => {
              setFailed(false);
              setRound((n) => n + 1);
            }}
          >
            Try again
          </Button>
        }
      />
    );
  }

  const billing = data?.billing ?? example;
  const { status, plan, card, invoices } = billing;
  const { name, seats } = planOf(plan);
  const taken = data?.team ? data.team.members.length + data.team.invites.length : 1;
  const left = daysTo(billing.until);
  const isLive = status !== "ending" && status !== "ended";

  return (
    <>
      <h2 className="text-2xl font-medium tracking-[-0.03em]">Billing</h2>
      <Skeleton className="mt-8" loading={!data} label="Loading your billing">
        <div className="grid gap-10">
          {status === "past-due" ? (
            <Alert
              tone="bad"
              title="Your last payment didn’t go through"
              action={
                canChange ? (
                  <Button variant="soft" onClick={changeCard}>
                    Update the card
                  </Button>
                ) : undefined
              }
            >
              Everything still works. If it isn&apos;t paid by {dayText(billing.until)}, the team can look at projects
              but not change them. Nothing is deleted.
            </Alert>
          ) : null}
          {status === "ending" ? (
            <Alert
              tone="warn"
              title={`${name} ends on ${dayText(billing.until)}`}
              action={
                canChange ? (
                  <Button variant="soft" onClick={resume}>
                    Keep my plan
                  </Button>
                ) : undefined
              }
            >
              Until then nothing changes, and you won&apos;t be charged again.
            </Alert>
          ) : null}
          {problem ? (
            <Alert tone="bad" title="It didn’t go through">
              {problem}
            </Alert>
          ) : null}

          <section>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
              <div className="min-w-0">
                <Badge tone={states[status].tone} announce>
                  {states[status].name}
                </Badge>
                <p className="mt-4 text-5xl font-medium tracking-[-0.045em]">{name}</p>
                <p className="mt-3 text-pretty text-muted-foreground tabular-nums">{whenOf(billing)}</p>
              </div>
              {canChange ? (
                <Button
                  as={Link}
                  href={`${base}/plans`}
                  variant={status === "trial" || status === "ended" ? "solid" : "soft"}
                >
                  {status === "trial" || status === "ended" ? "Choose a plan" : "Change plan"}
                </Button>
              ) : null}
            </div>
            <div className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
              <Progress
                label="People"
                value={Math.min(100, Math.round((taken / seats) * 100))}
                format={() => `${String(taken)} of ${String(seats)}`}
                note={taken >= seats ? "That’s everyone this plan has room for" : "Open invites count too"}
              />
              {status === "trial" ? (
                <Progress
                  label="Free trial"
                  value={Math.round(((14 - Math.min(14, left)) / 14) * 100)}
                  format={() => `${String(left)} ${left === 1 ? "day" : "days"} left`}
                  note={card ? "Your card is only charged after that" : "No card needed until then"}
                />
              ) : null}
            </div>
          </section>

          <Section
            title="Card"
            aside={
              canChange ? (
                <Button variant="soft" onClick={changeCard}>
                  {card ? "Change card" : "Add a card"}
                </Button>
              ) : undefined
            }
          >
            <p className="text-muted-foreground tabular-nums">
              {card ? (
                <>
                  <span className="text-foreground">
                    {card.brand} ending {card.last4}
                  </span>
                  , good until {card.expires}
                  {status === "active" ? `. Charged ${inDays(left)}.` : "."}
                </>
              ) : (
                "None yet. You can add one whenever you’re ready."
              )}
            </p>
          </Section>

          {invoices.length > 0 ? (
            <section className="border-t border-border pt-7">
              <Table
                className="sm:-mx-2.5 sm:w-[calc(100%+1.25rem)]"
                caption="Invoices"
                columns={columns}
                rows={invoices}
                keyOf={({ id }) => id}
              />
            </section>
          ) : (
            <Section title="Invoices">
              <p className="text-muted-foreground">The first one comes with your first payment.</p>
            </Section>
          )}

          {isLive && canChange && data ? (
            <div className="border-t border-border pt-6">
              <Button variant="plain" className="-ms-4" onClick={() => setLeaving(true)}>
                {status === "trial" ? "End the trial" : "Cancel the plan"}
              </Button>
            </div>
          ) : null}
        </div>
      </Skeleton>
      {data ? (
        <CancelPlan
          billing={billing}
          open={leaving}
          onClose={() => setLeaving(false)}
          onDone={(next) => {
            put(next);
            setLeaving(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : null}
      {canChange ? null : (
        <p className="mt-10 text-sm text-muted-foreground">
          Only an owner or an admin can change the plan or the card.
        </p>
      )}
    </>
  );
}
