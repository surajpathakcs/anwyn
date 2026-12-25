import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { DayDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "notifications") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Notification centre">
        New things wait for you. What you&apos;re reading never moves, and what you&apos;ve dealt with leaves by a
        flick.
      </DocHeader>

      <DayDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        While you&apos;re scrolled down, pointing at the list or working in it with the keyboard, new notices wait
        behind a button that counts them. Whatever changes around the row you&apos;re on, it stays where it is.
      </p>
      <p className={p}>
        A notice is read when it&apos;s opened or by its dot, never for having been seen. Flick a row aside, press its
        cross or press Delete to remove it, and there are five seconds to undo. Notices with the same <C>group</C> are
        stacked under the newest.
      </p>

      <Blueprint slug="notifications">The new one waits; the row under the eye holds.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="notifications" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Bell, Notifications } from "anwyn/notifications";
import "anwyn/notifications.css";

<Notifications
  items={[{ id: "1", title: "The ferry is late", at: new Date(), group: "ailsa", href: "/messages/1" }]}
  onRead={markRead}
  onRemove={remove}
/>
<Bell count={unread} onClick={openList} />`}</Code>
      <p className={p}>
        The list scrolls within itself, up to <C>--anwyn-notifications-height</C>. Put it in a popover, a sidebar or a
        page.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "items",
            type: "{ id, title, text?, at, read?, group?, picture?, href?, action? }[]",
            children: "Shown newest first. The same id with a later time is news again.",
          },
          {
            name: "onRead",
            type: "(ids) => unknown",
            optional: true,
            children: "Rows were read. A rejected promise makes them unread again.",
          },
          {
            name: "onRemove",
            type: "(ids) => unknown",
            optional: true,
            children:
              "Called after the time for undoing, or as the page is left before then: send it with fetch's keepalive, so that it still arrives. Rows you keep, or reject, come back.",
          },
          { name: "onMore", type: "() => Promise", optional: true, children: "Fetches older ones." },
          { name: "more", type: "boolean", default: "false", children: "Whether there are older ones." },
          { name: "filter", type: "boolean", default: "false", children: "Offers All and Unread." },
          { name: "empty", type: "ReactNode", default: '"Nothing new."', children: "What an empty list says." },
          { name: "locale", type: "string", default: '"en-US"', children: "For dates and times." },
          { name: "labels", type: "Partial<NotificationsLabels>", optional: true, children: "The words." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        <C>Bell</C> is a button that takes <C>count</C>, <C>max</C> (99) and <C>labels.bell(count)</C>. Its count rolls,
        and it nods once when the count grows.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-notifications-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-notifications-muted", light: "#66625a", dark: "#a19d94", children: "Times and days." },
          { name: "--anwyn-notifications-paper", light: "#fdfcfa", dark: "#2a2926", children: "The list." },
          { name: "--anwyn-notifications-rule", light: "#2624211c", dark: "#eae7df1f", children: "Lines." },
          { name: "--anwyn-notifications-accent", light: "#3f6b4f", dark: "#8fbf9c", children: "Dots and links." },
          { name: "--anwyn-notifications-accent-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on it." },
          { name: "--anwyn-notifications-danger", light: "#a8452f", dark: "#e08a72", children: "What went wrong." },
          { name: "--anwyn-notifications-height", light: "30em", dark: "30em", children: "The most it grows." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The list is a feed with one tab stop. Up and Down or Page Up and Page Down walk the rows, Home and End go to the
        ends, Enter opens and Delete removes. The undo waits for as long as the keyboard is on it. If the row with the
        focus goes, its neighbour takes it. New notices are said as a count, a few seconds apart at most.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Nothing slides, nods or rolls. A row follows your finger, then is where it ends up.</p>
    </DocPage>
  );
}
