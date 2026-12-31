import type { ReactNode } from "react";
import { Button } from "anwyn/button";
import { Chart } from "anwyn/chart";
import "anwyn/button.css";
import "anwyn/chart.css";

const paid = [
  { week: "3 Nov", now: 2100, before: 1400 },
  { week: "10 Nov", now: 2900, before: 2200 },
  { week: "17 Nov", now: 2600, before: 2500 },
  { week: "24 Nov", now: 3900, before: 2300 },
  { week: "1 Dec", now: 4300, before: 2900 },
  { week: "8 Dec", now: 5200, before: 3100 },
];

const invoices = [
  { to: "Harbour Coffee", what: "Menu and signs", sum: "£1,240", state: "Paid today" },
  { to: "North Wall Climbing", what: "Website, second half", sum: "£3,600", state: "Reminder sent" },
  { to: "Fern & Daughters", what: "Packaging", sum: "£860", state: "Due Friday" },
  { to: "Lowe Architects", what: "Drawings for print", sum: "£2,150", state: "Sent this morning" },
];

function Example() {
  return (
    <div className="grid gap-10 md:grid-cols-[1.15fr_1fr]">
      <div>
        <p className="text-sm text-muted-foreground">Paid since November</p>
        <p className="mt-1 text-4xl font-medium tracking-[-0.03em] tabular-nums">£21,000</p>
        <Chart
          kind="area"
          label="Paid each week, in pounds"
          data={paid}
          x="week"
          height={190}
          format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
          series={[
            { id: "now", name: "This year" },
            { id: "before", name: "Last year" },
          ]}
          className="mt-6"
        />
      </div>
      <ul className="divide-y divide-border">
        {invoices.map(({ to, what, sum, state }) => (
          <li key={to} className="flex justify-between gap-4 py-4 first:pt-0">
            <span>
              <span className="block font-medium">{to}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{what}</span>
            </span>
            <span className="text-right">
              <span className="block tabular-nums">{sum}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{state}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface HeroProductProps {
  /** Where the two buttons lead. */
  start?: string;
  tour?: string;
  /** Your product, in place of the example. */
  children?: ReactNode;
}

/** What it does in one line, and the product itself underneath. */
export function HeroProduct({ start = "#start", tour = "#tour", children = <Example /> }: HeroProductProps) {
  return (
    <section className="bg-background px-3 pt-20 pb-3 text-foreground sm:px-5 sm:pt-28 sm:pb-5">
      <div className="mx-auto max-w-3xl px-3 text-center">
        <h1 className="text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.98] font-medium tracking-[-0.045em] text-balance">
          Get paid without asking twice
        </h1>
        <p className="mx-auto mt-6 max-w-lg text-lg leading-relaxed text-pretty text-muted-foreground">
          Send an invoice in a minute. If it goes quiet, we write the polite reminder so you don’t have to.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Button href={start}>Send your first invoice</Button>
          <Button href={tour} variant="soft">
            See how it works
          </Button>
        </div>
      </div>

      <div className="relative isolate mt-16 overflow-hidden rounded-3xl px-3 pt-24 sm:mt-20 sm:px-10 sm:pt-56">
        <img src="/samples/p29-wide.jpg" alt="" className="absolute inset-0 -z-10 size-full object-cover object-top" />
        <div className="mx-auto max-w-4xl rounded-t-2xl bg-background p-5 shadow-2xl shadow-black/30 sm:p-9">
          {children}
        </div>
      </div>
    </section>
  );
}
