import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { BannerDemo, StormDemo, TonesDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "alert") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Alert">
        A message that stays in the page. It makes room for itself as it opens and gives it back as it closes, so
        nothing around it jumps. Press the button again halfway.
      </DocHeader>

      <StormDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Its height, its padding and the space around it open and close together, so what&apos;s below glides to its new
        place. That holds in a column with gaps too, where the last few pixels usually jump, and when several come or go
        at once.
      </p>
      <p className={p}>Each tone has its own colour and its own outline: a circle, a tick, a triangle, an octagon.</p>

      <Blueprint slug="alert">Halfway open: the page below has moved half as far.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="alert" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Alert, Banner } from "anwyn/alert";
import "anwyn/alert.css";

<Alert tone="warn" title="No ferry on Thursday afternoon">
  A gale is forecast from noon.
</Alert>`}</Code>
      <TonesDemo />

      <h3 className={h3}>One that can be closed</h3>
      <p className={p}>
        <C>onOpenChange</C> gives it a close button. It closes first and then calls you, so it moves the same whether
        you set <C>open</C> or take it out of the page. If you leave it open, it opens again.
      </p>
      <Code>{`<Alert
  tone="warn"
  title="No ferry on Thursday afternoon"
  action={<button onClick={moveToFriday}>Move to Friday</button>}
  open={storm}
  onOpenChange={setStorm}
/>

{failed && <Alert tone="bad" title="The card was refused" onOpenChange={setFailed} />}`}</Code>
      <p className={p}>
        A plain button or link in <C>action</C> is dressed to match. One with a class of its own is left alone.
      </p>

      <h3 className={h3}>A banner</h3>
      <p className={p}>
        Across the whole width, on one line where there&apos;s room. <C>sticky</C> keeps it at the top as the page
        scrolls.
      </p>
      <BannerDemo />
      <p className={p}>
        With <C>remember</C> it stays closed on that device. The server doesn&apos;t know that, so its page carries a
        tiny script that hides the banner before it&apos;s painted. Give each message a name of its own.
      </p>
      <Code>{`<Banner sticky tone="warn" title="Gale on Thursday." remember="gale-7-may">
  The afternoon boats won't sail.
</Banner>`}</Code>

      <h2 className={h2}>Alert props</h2>
      <PropsTable
        rows={[
          {
            name: "tone",
            type: '"info" | "good" | "warn" | "bad"',
            default: '"info"',
            children: "What kind of message it is.",
          },
          { name: "title", type: "ReactNode", optional: true, children: "The message in a few words." },
          { name: "children", type: "ReactNode", optional: true, children: "The rest of it." },
          { name: "action", type: "ReactNode", optional: true, children: "A button or a link." },
          { name: "icon", type: "ReactNode", default: "the tone's", children: "Another drawing, or null for none." },
          { name: "open", type: "boolean", optional: true, children: "If you keep track of it yourself." },
          { name: "defaultOpen", type: "boolean", default: "true", children: "Whether it starts open." },
          {
            name: "onOpenChange",
            type: "(open: boolean) => void",
            optional: true,
            children: "Gives it a close button. Called once it has closed.",
          },
          {
            name: "live",
            type: '"off" | "polite" | "assertive"',
            optional: true,
            children: "How screen readers are told. See Accessibility for what it does by itself.",
          },
          {
            name: "labels",
            type: "{ close?, info?, good?, warn?, bad? }",
            default: '"Close", "Note", "Done", "Warning", "Problem"',
            children: "The close button's name, and what's said before the message.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <h2 className={h2}>Banner props</h2>
      <p className={p}>The same, and:</p>
      <PropsTable
        rows={[
          { name: "sticky", type: "boolean", default: "false", children: "Stays at the top as the page scrolls." },
          {
            name: "remember",
            type: "string",
            optional: true,
            children: "A name in localStorage. Once closed, it stays closed on that device.",
          },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-alert-colour", light: "#262421", dark: "#eae7df", children: "The title." },
          { name: "--anwyn-alert-quiet", light: "#57534a", dark: "#b9b4a9", children: "The text under it." },
          { name: "--anwyn-alert-mark", light: "by tone", dark: "by tone", children: "The icon and the action." },
          { name: "--anwyn-alert-ground", light: "by tone", dark: "by tone", children: "What it's written on." },
          { name: "--anwyn-alert-line", light: "by tone", dark: "by tone", children: "Its edge." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        One that&apos;s in the page from the start is read in its place, like any text. One that appears later is a live
        region: a bad one is an alert, the others wait for a pause. <C>live</C> overrules that. The kind of message is
        said before it, as the icon can&apos;t be seen by everyone.
      </p>
      <p className={p}>
        In an app without a server, the start is the first thing the page shows. If that&apos;s a loading screen, or the
        visitor has come from another page of the app, a message counts as a later one: it opens, and it&apos;s told.
        Give it <C>live=&quot;off&quot;</C> if it shouldn&apos;t be.
      </p>
      <p className={p}>
        If the focus is inside when it closes, it goes on to what comes next in the page, or back to what came before.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>It&apos;s there, or it isn&apos;t.</p>
    </DocPage>
  );
}
