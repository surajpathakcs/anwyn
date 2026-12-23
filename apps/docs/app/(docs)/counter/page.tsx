import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { CounterDemo, PriceDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "counter") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Counter">
        Digits that roll like the wheels of a counter, up as the number grows and down as it shrinks. Choose a peak,
        then another before it has settled.
      </DocHeader>

      <CounterDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Each digit is a wheel of ten. When the number grows, every wheel turns forwards, so nine rolls on to nought
        instead of running all the way back. When it shrinks, they turn the other way.
      </p>
      <p className={p}>
        Digits keep their places: going from 99 to 100, a new wheel opens on the left and the others stay where they
        are. All digits have one width, so nothing trembles.
      </p>

      <Blueprint slug="counter">Three wheels passing between digits, seen through the slot.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="counter" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Counter } from "anwyn/counter";
import "anwyn/counter.css";

<Counter value={8849} />`}</Code>

      <h3 className={h3}>Money, percentages and other languages</h3>
      <p className={p}>
        <C>format</C> takes what the browser&apos;s own <C>Intl.NumberFormat</C> takes. <C>locale</C> decides the order,
        the marks and the digits themselves.
      </p>
      <Code>{`<Counter value={total} locale="de-DE" format={{ style: "currency", currency: "EUR" }} />
<Counter value={total} locale="ne-NP" format={{ style: "currency", currency: "NPR" }} />`}</Code>
      <PriceDemo />

      <h3 className={h3}>Roll when it comes into view</h3>
      <Code>{`<Counter value={8849} from={0} />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "value", type: "number", children: "The number to show. Change it and the digits roll." },
          {
            name: "from",
            type: "number",
            optional: true,
            children: "Shown until it comes into view, when it rolls to value. Left out, it starts at value.",
          },
          {
            name: "format",
            type: "Intl.NumberFormatOptions",
            optional: true,
            children: "Currency, percent, units, decimals.",
          },
          { name: "locale", type: "string", default: '"en-US"', children: "Whose way of writing numbers to use." },
        ]}
      />
      <p className={p}>All other props go to the element. Size, weight and colour are your own.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[{ name: "--anwyn-counter-time", light: "900ms", dark: "900ms", children: "How long a roll takes." }]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Screen readers get the number as ordinary text, always the real one, even before it has rolled. Changes
        aren&apos;t announced by themselves. If they should be, put it inside an element with{" "}
        <C>aria-live=&quot;polite&quot;</C>.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The number simply changes.</p>
    </DocPage>
  );
}
