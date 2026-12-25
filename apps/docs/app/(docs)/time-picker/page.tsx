import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { SupperDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "time-picker") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Time picker">
        A time of day. Type it any way you like, or open the list, which on a phone is two wheels to turn with a finger.
      </DocHeader>

      <SupperDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The field reads <C>2.30pm</C>, <C>1430</C>, <C>9</C> or <C>noon</C>, and writes it the way the language does
        when you leave. Typing <C>7</C> where only the evening can be chosen means seven in the evening.
      </p>
      <p className={p}>
        The list opens at the time chosen, or else the one nearest now. The wheels only offer times that can be chosen,
        and nothing is taken until you press Done.
      </p>
      <p className={p}>
        The value is always <C>&quot;14:30&quot;</C>, as a native time field sends it, however it is written.
      </p>

      <Blueprint slug="time-picker">Two drums and the band they come to rest in.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="time-picker" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { TimePicker } from "anwyn/time-picker";
import "anwyn/time-picker.css";

<TimePicker label="Supper at" name="supper" min="18:00" max="21:00" step={15} required />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the time is for." },
          {
            name: "value, defaultValue",
            type: "string",
            optional: true,
            children: 'A time as "14:30", or "" for none.',
          },
          {
            name: "onValueChange",
            type: "(value: string) => void",
            optional: true,
            children: "Called when it changes.",
          },
          {
            name: "min, max",
            type: "string",
            optional: true,
            children: "The earliest and latest time. A min later than max runs past midnight.",
          },
          {
            name: "step",
            type: "number",
            default: "5",
            children: "Minutes between the times offered. Others can still be typed.",
          },
          { name: "hour12", type: "boolean", default: "the locale's", children: "With am and pm, or without." },
          {
            name: "locale",
            type: "string",
            default: 'the page\'s lang, else "en-GB"',
            children: "How times are written and read.",
          },
          { name: "name", type: "string", optional: true, children: "The field's name in a form." },
          { name: "required", type: "boolean", default: "false", children: "A form can't be sent without it." },
          { name: "disabled", type: "boolean", default: "false", children: "Turns it off." },
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath." },
          { name: "error", type: "string | null", optional: true, children: "What is wrong, if anything." },
          {
            name: "labels",
            type: "Partial<TimeLabels>",
            optional: true,
            children: "The words it says: open, close, done, hours, minutes, period, invalid, missing, outside.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-time-colour", light: "#262421", dark: "#eae7df", children: "Words and the chosen time." },
          { name: "--anwyn-time-quiet", light: "#6a665e", dark: "#a19d94", children: "Label, hint and button." },
          { name: "--anwyn-time-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "Field and band." },
          { name: "--anwyn-time-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "Outlines." },
          { name: "--anwyn-time-paper", light: "#fdfcfa", dark: "#2a2926", children: "What the times lie on." },
          { name: "--anwyn-time-error", light: "#a8452f", dark: "#e08a72", children: "What is wrong." },
          { name: "--anwyn-time-radius", light: "0.875em", dark: "0.875em", children: "Corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        A time can always be typed. In the field, the down arrow opens the times. In the list and on a wheel, the
        arrows, Page Up, Page Down, Home and End move, and Escape closes. The focus goes back to the button it came
        from.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The list, the sheet and the wheels change at once.</p>
    </DocPage>
  );
}
