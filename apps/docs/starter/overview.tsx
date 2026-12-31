"use client";

import { useState } from "react";
import Link from "next/link";
import { Chart } from "anwyn/chart";
import { Empty } from "anwyn/empty";
import { toast } from "anwyn/toast";
import "anwyn/chart.css";
import "anwyn/empty.css";
import "anwyn/toast.css";
import { useAccount } from "@/account/session";
import { awayText, dayFrom, lateText, locale, money, pounds } from "./amounts";
import { invoices } from "./base";
import { getOverview, setExamples, type Invoice, type Overview as Data } from "./data";
import { GoingButton } from "./landing";
import { Failed, Panel, quietLink } from "./parts";
import { ReminderWords } from "./reminder-words";
import { Start } from "./start";
import { useLoad } from "./use-load";
import { useRemind } from "./use-remind";
import { Waiting } from "./waiting";

function greeting(name: string): string {
  const hour = new Date().getHours();
  const time = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return name ? `${time}, ${name.split(" ")[0]}` : time;
}

/** Who owes what, and what to do about it. For a new account, where to begin. */
export function Overview() {
  const { session } = useAccount();
  const { data, failed, again } = useLoad(getOverview);
  const [isReading, setReading] = useState(false);
  if (failed && !data) return <Failed again={again} />;
  if (!data) return <Waiting />;

  const isNew = data.count === 0;
  return (
    <>
      <p className="text-muted-foreground">{greeting(session?.user.name ?? "")}</p>
      <h1
        id="overview"
        tabIndex={-1}
        className="outline-none mt-2 max-w-3xl text-4xl leading-[1.08] font-medium tracking-[-0.04em] text-balance tabular-nums sm:text-5xl"
      >
        {isNew ? "Let’s get you paid" : <Owed owed={data.owed} late={data.late} />}
      </h1>
      <div
        className={`mt-10 grid gap-14 ${isNew && !data.start.isHidden ? "items-center lg:grid-cols-[1.35fr_1fr]" : ""}`}
      >
        {data.start.isHidden ? null : (
          <Start
            hasSent={data.start.hasSent}
            hasReadReminder={data.start.hasReadReminder}
            onReadReminder={() => setReading(true)}
            onHidden={again}
          />
        )}
        {isNew ? <Nothing onFilled={again} /> : <Books data={data} onChange={again} />}
      </div>
      <ReminderWords open={isReading} onClose={() => setReading(false)} onSaved={again} />
    </>
  );
}

function Owed({ owed, late }: { owed: number; late: number }) {
  if (owed === 0) return "Nothing is owed to you just now";
  return (
    <>
      You’re owed {money(owed)}
      <span className="block text-muted-foreground">
        {late === owed
          ? "and all of it is late"
          : late > 0
            ? `and ${money(late)} of it is late`
            : "and none of it is late"}
      </span>
    </>
  );
}

function Nothing({ onFilled }: { onFilled: () => void }) {
  const { ask } = useAccount();
  const fill = async (): Promise<void> => {
    const answer = await ask(() => setExamples(true));
    if (!answer.ok) {
      toast.failed("They couldn’t be added", { text: answer.message });
      throw new Error("Not added");
    }
    onFilled();
    toast.done("Half a year of examples", { text: "Ctrl K takes them away again." });
  };
  return (
    <Empty
      className="py-6"
      picture="chart"
      title="This is where you’ll see who owes what"
      text="Who is late, what comes in next, and how the months compare. It starts with your first invoice."
      action={
        <GoingButton landing="overview" variant="soft" onClick={fill}>
          Look around with examples
        </GoingButton>
      }
    />
  );
}

function Books({ data, onChange }: { data: Data; onChange: () => void }) {
  const { nudge, next, months, paidThisMonth, paidLastMonth } = data;
  return (
    <>
      <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[1.35fr_1fr]">
        <Panel
          title="Worth a nudge"
          aside={
            nudge.length > 0 ? (
              <Link href={`${invoices}?status=late`} className={`text-sm text-muted-foreground ${quietLink}`}>
                Everyone who is late
              </Link>
            ) : null
          }
        >
          <Nudges late={nudge} onChange={onChange} />
        </Panel>
        <Panel title="Coming in next">
          {next.length > 0 ? (
            <ul className="divide-y divide-border border-y border-border">
              {next.map((one) => (
                <Row key={one.id} invoice={one} text={`Due ${awayText(one.due)}`} />
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Nothing is waiting to be paid.</p>
          )}
        </Panel>
      </div>
      {months.some(({ paid }) => paid > 0) ? (
        <Panel
          title="Paid to you"
          aside={
            <p className="text-sm text-muted-foreground tabular-nums">
              {money(paidThisMonth)} so far this month, {money(paidLastMonth)} last month
            </p>
          }
        >
          <Chart
            className="mt-4"
            kind="bar"
            label="Paid to you, by month"
            data={months}
            x="month"
            series={[{ id: "paid", name: "Paid" }]}
            standout="last"
            format={{ ...pounds, maximumFractionDigits: 0 }}
            locale={locale}
            height={220}
          />
        </Panel>
      ) : null}
    </>
  );
}

function Nudges({ late, onChange }: { late: Invoice[]; onChange: () => void }) {
  const remind = useRemind(onChange);
  if (late.length === 0) return <p className="text-muted-foreground">Nobody. Nothing is late.</p>;
  return (
    <ul className="divide-y divide-border border-y border-border">
      {late.map((one) => (
        <Row key={one.id} invoice={one} text={lateText(one.due)}>
          {one.reminded === dayFrom() ? (
            <p className="flex min-h-11 items-center text-sm text-muted-foreground">Reminded today</p>
          ) : (
            <GoingButton landing={`row-${one.id}`} variant="soft" onClick={() => remind([one.id])}>
              Remind<span className="sr-only"> {one.client}</span>
            </GoingButton>
          )}
        </Row>
      ))}
    </ul>
  );
}

function Row({ invoice, text, children }: { invoice: Invoice; text: string; children?: React.ReactNode }) {
  return (
    <li className="flex min-h-18 items-center gap-4 py-3">
      <Link
        id={`row-${invoice.id}`}
        href={`${invoices}?open=${invoice.id}`}
        className="group flex min-w-0 flex-1 items-center gap-4"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate underline-offset-4 group-hover:underline">{invoice.client}</span>
          <span className="mt-0.5 block text-sm text-muted-foreground">{text}</span>
        </span>
        <span className="tabular-nums">{money(invoice.total)}</span>
      </Link>
      {children}
    </li>
  );
}
