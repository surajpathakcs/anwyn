// The pictures on your front page, and the words beside them. They show what the app does, so when you change one, look
// at the other.
import { Chart } from "anwyn/chart";
import "anwyn/chart.css";
import type { Feature } from "@/sections/features-scroll";
import { locale, pounds } from "./amounts";

const faint = "text-muted-foreground";
const months = [
  { month: "Jul", paid: 3100 },
  { month: "Aug", paid: 2600 },
  { month: "Sep", paid: 4300 },
  { month: "Oct", paid: 3900 },
  { month: "Nov", paid: 5200 },
  { month: "Dec", paid: 5700 },
];
const waiting = [
  { client: "North Wall Climbing", sum: "£3,600", state: "12 days late" },
  { client: "Marram Hotel", sum: "£1,980", state: "3 days late" },
  { client: "Fern & Daughters", sum: "£860", state: "Due in 4 days" },
];

function Waiting() {
  return (
    <ul className="divide-y divide-border">
      {waiting.map(({ client, sum, state }) => (
        <li key={client} className="flex justify-between gap-4 py-4 first:pt-0 last:pb-0">
          <span>
            {client}
            <span className={`mt-0.5 block text-sm ${faint}`}>{state}</span>
          </span>
          <span className="tabular-nums">{sum}</span>
        </li>
      ))}
    </ul>
  );
}

/** The overview, in small. */
export function AppPicture() {
  return (
    <div className="grid gap-10 md:grid-cols-[1.15fr_1fr]">
      <div>
        <p className={`text-sm ${faint}`}>You’re owed</p>
        <p className="mt-1 text-4xl font-medium tracking-[-0.03em] tabular-nums">£6,440</p>
        <Chart
          kind="bar"
          label="Paid to you, by month"
          data={months}
          x="month"
          series={[{ id: "paid", name: "Paid" }]}
          standout="last"
          format={{ ...pounds, maximumFractionDigits: 0 }}
          locale={locale}
          height={190}
          className="mt-6"
        />
      </div>
      <Waiting />
    </div>
  );
}

function Reminder() {
  return (
    <div className="space-y-4 text-[0.9375rem] leading-relaxed">
      <p className={`border-b border-border pb-4 ${faint}`}>
        To <span className="text-foreground">North Wall Climbing</span>
      </p>
      <p>Hi,</p>
      <p>Just a nudge about this invoice, which was due a few days ago.</p>
      <p>If it’s already on its way, ignore me.</p>
      <p>Robin</p>
    </div>
  );
}

function Written() {
  return (
    <div className="text-[0.9375rem]">
      <p className={faint}>Invoice 0142</p>
      <p className="mt-1 text-5xl font-medium tracking-[-0.04em] tabular-nums">£3,600</p>
      <p className={`mt-2 ${faint}`}>To be paid by 14 January</p>
      <dl className="mt-8 space-y-3 border-t border-border pt-4">
        {[
          ["Website, second half", "£3,200"],
          ["Route maps", "£400"],
        ].map(([what, sum]) => (
          <div key={what} className="flex justify-between gap-4">
            <dt>{what}</dt>
            <dd className="tabular-nums">{sum}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export const tourTitle = "The part of the job nobody likes, made short";
export const features: Feature[] = [
  {
    name: "See it as they will",
    text: "While you write an invoice, the one your client gets takes shape beside it. Nothing to check afterwards.",
    picture: <Written />,
  },
  {
    name: "Know who is late",
    text: "Whoever has kept you waiting longest comes first, with how many days it has been.",
    picture: <Waiting />,
  },
  {
    name: "The reminder is written",
    text: "It goes when you press the button, and you can take it back in the moments after. Change the words once, and it says it your way.",
    picture: <Reminder />,
  },
];
