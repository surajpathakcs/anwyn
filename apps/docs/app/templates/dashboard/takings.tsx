import { Counter } from "anwyn/counter";
import "anwyn/counter.css";
import { money, pounds, takings } from "./content";
import { Heading } from "./heading";

interface TakingsProps {
  /** Paid since the page was opened. */
  extra: number;
  /** Not yet paid, across the bookings listed. */
  owed: number;
}

export function Takings({ extra, owed }: TakingsProps) {
  const lines = takings.map((line, i) => (i === takings.length - 1 ? { ...line, amount: line.amount + extra } : line));
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  return (
    <section id="money" aria-labelledby="money-title" className="scroll-mt-6">
      <Heading id="money-title">Taken in June</Heading>
      <Counter value={total} format={pounds} locale="en-GB" className="text-4xl tracking-tight tabular-nums" />
      <dl className="mt-4 grid gap-1.5 text-sm tabular-nums">
        {lines.map((line) => (
          <div key={line.week} className="flex justify-between gap-4">
            <dt className="text-(--quiet)">{line.week}</dt>
            <dd>{money(line.amount)}</dd>
          </div>
        ))}
        <div className="mt-3 flex justify-between gap-4">
          <dt className="text-(--quiet)">Still to collect</dt>
          <dd>{money(owed)}</dd>
        </div>
      </dl>
    </section>
  );
}
