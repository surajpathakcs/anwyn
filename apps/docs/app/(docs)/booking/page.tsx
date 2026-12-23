import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BookingDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "booking") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Booking">
        Press a day and the month folds to your week, with the free times under it. Press a time and it becomes the
        summary you confirm.
      </DocHeader>

      <BookingDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The week you chose stays, so changing the day is one press. If a time has gone by the time you confirm, you are
        taken back to the others, and what you typed is kept. Try 11:00 on the first day.
      </p>
      <p className={p}>
        Times are shown in the visitor&apos;s own zone, or the one you give, and the line at the bottom changes it. The
        chosen moment stays the same.
      </p>

      <Blueprint slug="booking">Five weeks folding to one.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="booking" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Booking } from "anwyn/booking";
import "anwyn/booking.css";

<Booking
  title="Introductory call"
  duration={30}
  slots={["2027-06-01T08:00:00Z", "2027-06-01T09:00:00Z"]}
  onBook={async ({ start, data }) => {
    const reply = await fetch("/api/book", { method: "POST", body: data });
    if (!reply.ok) throw new Error("gone");
  }}
>
  <input name="name" required />
</Booking>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "slots",
            type: "string[]",
            children: (
              <>
                The free starts, as ISO instants with <C>Z</C> or an offset. Past ones are not offered.
              </>
            ),
          },
          { name: "duration", type: "number", children: "Minutes." },
          { name: "title", type: "string", children: "What is booked." },
          {
            name: "onBook",
            type: "(choice) => Promise<void>",
            children: "Given start, end, timeZone and data (your fields). Reject if the time is gone.",
          },
          { name: "children", type: "ReactNode", optional: true, children: "Your own fields for the last step." },
          { name: "month", type: "string", optional: true, children: 'The month shown, "2027-06", if you keep it.' },
          {
            name: "defaultMonth",
            type: "string",
            default: "the first free slot's",
            children: "The month to start on.",
          },
          { name: "onMonthChange", type: "(month: string) => void", optional: true, children: "Fetch more here." },
          { name: "loading", type: "boolean", default: "false", children: "The slots are on their way." },
          { name: "timeZone", type: "string", default: "the visitor's", children: "The zone to show times in." },
          { name: "locale", type: "string", default: "the page's lang", children: "How dates and times are written." },
          { name: "weekStart", type: "number", default: "from the locale", children: "0 is Sunday." },
          { name: "labels", type: "Partial<BookingLabels>", optional: true, children: "Your own words." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        It is at most 24em wide, and takes all of its space below that. A class can change the width. Everything is in
        em, so the font size scales it.
      </p>
      <VarsTable
        rows={[
          { name: "--anwyn-book-colour", light: "#262421", dark: "#eae7df", children: "Words and the chosen day." },
          { name: "--anwyn-book-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on it." },
          { name: "--anwyn-book-quiet", light: "#6a665e", dark: "#a19d94", children: "Quiet words." },
          { name: "--anwyn-book-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "Under free days." },
          { name: "--anwyn-book-deep", light: "#262421 at 13%", dark: "#eae7df at 17%", children: "Under the mouse." },
          { name: "--anwyn-book-error", light: "#a8452f", dark: "#e08a72", children: "A time that has gone." },
          { name: "--anwyn-book-success", light: "#3f6b4f", dark: "#8fbf9c", children: "Booked." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The month is a grid with one tab stop. Arrows move by day and week, Home and End to the ends of the week, Page
        Up and Page Down by month, with Shift by year. Each free day says how many times it has. Every step moves the
        focus to its heading, and going back returns it to the day or time it came from. Month changes, no times left, a
        time that has gone and Booked are announced. The zone is an ordinary list.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Nothing folds or travels: each step is simply there.</p>
    </DocPage>
  );
}
