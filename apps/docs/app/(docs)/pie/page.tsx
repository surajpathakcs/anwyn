import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { PieDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "pie") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Pie">
        Where the guests of a small guest house come from. Change the season and each part grows or shrinks from where
        it was, then point at one.
      </DocHeader>

      <PieDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        People are poor at comparing slices, so every number is written beside it and nothing waits behind a mouse. Past
        six parts, the smallest are put together. The percents are rounded so that they always add up to 100.
      </p>

      <Blueprint slug="pie">The smallest parts become one.</Blueprint>

      <h2 className={h2}>Which shape</h2>
      <p className={p}>
        A ring or a pie shows that one part is most of it, or half. When the parts are close to each other, use{" "}
        <C>bar</C>: lengths are easier to compare than angles. To compare the same parts over several months, use a
        stacked <C>Chart</C>.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="pie" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Pie } from "anwyn/pie";
import "anwyn/pie.css";

<Pie
  label="Guests by country"
  data={[
    { id: "uk", name: "United Kingdom", value: 214 },
    { id: "de", name: "Germany", value: 96 },
    { id: "fr", name: "France", value: 71 },
  ]}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "data", type: "{ id, name, value, colour? }[]", children: "The parts, in the order they're drawn." },
          { name: "label", type: "string", children: "What it shows, for screen readers." },
          { name: "kind", type: '"donut" | "pie" | "bar"', default: '"donut"', children: "Its shape." },
          { name: "most", type: "number", default: "6", children: "Parts to draw before the rest are put together." },
          { name: "other", type: "string", default: '"Other"', children: "What the rest are called." },
          { name: "total", type: "string", default: '"Total"', children: "Under the sum in the ring." },
          { name: "centre", type: "ReactNode", optional: true, children: "In the ring, in place of the sum." },
          { name: "format", type: "Intl.NumberFormatOptions", optional: true, children: "How numbers are written." },
          { name: "locale", type: "string", default: '"en-US"', children: "Whose way of writing them." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        The six colours were checked, in this order, for people who don&apos;t see all of them. If you bring your own,
        check them too.
      </p>
      <VarsTable
        rows={[
          { name: "--anwyn-pie-1", light: "#5b7f2e", dark: "#6f9a45", children: "First part." },
          { name: "--anwyn-pie-2", light: "#2f78a8", dark: "#3f8cc0", children: "Second part." },
          { name: "--anwyn-pie-3", light: "#d08a1f", dark: "#c98a2c", children: "Third part." },
          { name: "--anwyn-pie-4", light: "#2a9d8a", dark: "#2fa08c", children: "Fourth part." },
          { name: "--anwyn-pie-5", light: "#c0563a", dark: "#cc664a", children: "Fifth part." },
          { name: "--anwyn-pie-6", light: "#7d5aa6", dark: "#9273c4", children: "Sixth part." },
          { name: "--anwyn-pie-other", light: "#a5a199", dark: "#77736b", children: "The rest." },
          { name: "--anwyn-pie-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-pie-quiet", light: "#6a665e", dark: "#a19d94", children: "Percents." },
          { name: "--anwyn-pie-line", light: "#262421 at 10%", dark: "#eae7df at 13%", children: "Lines." },
          { name: "--anwyn-pie-size", light: "13rem", dark: "13rem", children: "How wide the ring is." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        What a screen reader finds is a table with a name, an amount and a share in each row. It is the same table
        everybody sees, so there is nothing to discover by pointing.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>It is drawn at once and changes at once.</p>
    </DocPage>
  );
}
