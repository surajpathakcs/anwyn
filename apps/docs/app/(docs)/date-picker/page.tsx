import type { Metadata } from "next";
import {
  Blueprint,
  C,
  Code,
  DocHeader,
  DocPage,
  Install,
  PhotoCredits,
  PropsTable,
  VarsTable,
  h2,
  h3,
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { CalendarDemo, FerryDemo, RulesDemo, StayDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "date-picker") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Date picker">
        A day, or a first and a last, typed or picked. Open the calendar, press the day you arrive, then point along to
        the day you leave.
      </DocHeader>

      <StayDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The field reads what you type, such as <C>3 jan</C> or <C>03/01/2027</C>, and tidies it when you leave. The
        calendar opens under it, or from the bottom of a phone.
      </p>
      <p className={p}>
        Months slide the way you go, by the arrows, with a finger or by the keys. Press the month&apos;s name to jump to
        another month or year.
      </p>
      <p className={p}>
        In a range, the first press is the first day and the next is the last. Between them the band only shows where
        you point. An earlier day becomes the new first day, and a press on a finished range starts another. A range can
        be any length unless you set a limit.
      </p>
      <p className={p}>
        Days are plain strings like <C>2027-05-13</C>, never <C>Date</C>, so a time zone can&apos;t move them. In a
        range the last day is the one you leave on, so it may be a day someone else arrives.
      </p>

      <Blueprint slug="date-picker">
        A stay that runs over the end of a week. The band is one piece in each week.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="date-picker" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { DatePicker } from "anwyn/date-picker";
import "anwyn/date-picker.css";

<DatePicker label="Ferry from Mallaig" name="ferry" min="2027-04-01" />`}</Code>
      <FerryDemo />

      <h3 className={h3}>A range</h3>
      <Code>{`import { DateRangePicker } from "anwyn/date-picker";

<DateRangePicker
  label="Your stay"
  name="stay" // sent as stay.from and stay.to
  noteOf={(day) => prices[day]}
/>`}</Code>

      <h3 className={h3}>A range with limits</h3>
      <p className={p}>
        This one is limited on purpose: 2 to 14 nights, from April to October, around nights that are taken. Press a day
        that can&apos;t be had and the calendar says why.
      </p>
      <Code>{`<DateRangePicker
  label="A stay of 2 to 14 nights"
  min="2027-04-01"
  max="2027-10-31"
  minNights={2}
  maxNights={14}
  isUnavailable={(day) => taken.has(day)}
/>`}</Code>
      <RulesDemo />

      <h3 className={h3}>The calendar on its own</h3>
      <Code>{`import { Calendar } from "anwyn/date-picker";

<Calendar onValueChange={(day) => setDay(day)} />`}</Code>
      <CalendarDemo />

      <h2 className={h2}>Props</h2>
      <p className={p}>All three take these.</p>
      <PropsTable
        rows={[
          { name: "min, max", type: "string", optional: true, children: "The first and last day that can be chosen." },
          {
            name: "isUnavailable",
            type: "(day: string) => boolean",
            optional: true,
            children: "Says which days are taken. They are struck through.",
          },
          {
            name: "locale",
            type: "string",
            default: 'the page\'s lang, else "en-GB"',
            children: "How dates are written and read.",
          },
          { name: "weekStart", type: "number", default: "the locale's", children: "0 is Sunday, 6 is Saturday." },
          {
            name: "noteOf",
            type: "(day: string) => ReactNode",
            optional: true,
            children: "A price or note under a day.",
          },
          {
            name: "defaultMonth",
            type: "string",
            default: "this month",
            children: 'The month to open on, as "2027-05".',
          },
          {
            name: "labels",
            type: "Partial<DateLabels>",
            optional: true,
            children:
              "The words it says: open, close, previous, next, months, earlier, later, unavailable, from, to, askFrom, askTo, clear, nights, invalid, refused, missing. And why a day of a range can't be had: tooEarly, tooLate, taken, blocked, noRoom, sameDay, tooShort, tooLong.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>The two pickers also take these.</p>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What is being asked for." },
          { name: "name", type: "string", optional: true, children: "The field's name in a form." },
          { name: "required", type: "boolean", default: "false", children: "A form can't be sent without it." },
          { name: "disabled", type: "boolean", default: "false", children: "Turns it off." },
          { name: "error", type: "string | null", optional: true, children: "What is wrong, if anything." },
        ]}
      />
      <p className={p}>And each has its own value.</p>
      <PropsTable
        rows={[
          {
            name: "value, defaultValue",
            type: "string",
            optional: true,
            children: 'DatePicker and Calendar: a day, or "" for none.',
          },
          {
            name: "value, defaultValue",
            type: "{ from, to }",
            optional: true,
            children: 'DateRangePicker: two days, "" for one not chosen.',
          },
          {
            name: "onValueChange",
            type: "(value) => void",
            optional: true,
            children: "Called with the day, or the range, when it changes.",
          },
          {
            name: "minNights",
            type: "number",
            default: "1",
            children: "DateRangePicker: the fewest nights. 0 allows one day.",
          },
          { name: "maxNights", type: "number", default: "no limit", children: "DateRangePicker: the most nights." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-date-colour", light: "#262421", dark: "#eae7df", children: "Words and the mark." },
          { name: "--anwyn-date-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on the mark." },
          { name: "--anwyn-date-quiet", light: "#6a665e", dark: "#a19d94", children: "Weekdays, notes, taken days." },
          { name: "--anwyn-date-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "Field and band." },
          { name: "--anwyn-date-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "Outlines." },
          { name: "--anwyn-date-paper", light: "#fdfcfa", dark: "#2a2926", children: "What the calendar opens on." },
          { name: "--anwyn-date-error", light: "#a8452f", dark: "#e08a72", children: "What is wrong." },
          { name: "--anwyn-date-radius", light: "0.875em", dark: "0.875em", children: "Corners." },
          { name: "--anwyn-date-cell", light: "2.75em", dark: "2.75em", children: "The width of a day." },
        ]}
      />
      <p className={p}>Everything is in em, so the font size scales it.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Dates can always be typed. The calendar is a grid in which each day is named in full, and a change of month is
        announced. In the field, the down arrow opens it. In the grid, the arrows move by a day or a week, Home and End
        go to the ends of the week, Page Up and Page Down change month, with Shift the year, and Escape closes. Taken
        days can be reached, and say they are unavailable.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Months, the mark, the band and the calendar itself change at once.</p>
      <PhotoCredits files={["p1018.jpg"]} />
    </DocPage>
  );
}
