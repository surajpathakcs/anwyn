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
import { ToastDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "toast") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Toast">
        Short messages that keep out of the way. Make a few, point at them to spread them out, and throw one off the
        side.
      </DocHeader>

      <ToastDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        New messages come to the front and the others wait behind. Point at the stack and it spreads out to be read, and
        their time stops running until you leave. It also stops while you&apos;re in another tab.
      </p>
      <p className={p}>
        A message can follow a piece of work: the ring turns while it runs, then closes round a tick. It&apos;s the same
        message all along, so nothing piles up.
      </p>

      <Blueprint slug="toast">Stacked, each is as tall as the first and ten pixels further back.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="toast" />

      <h2 className={h2}>Usage</h2>
      <p className={p}>
        Put one <C>Toaster</C> in the page, then call <C>toast</C> from anywhere.
      </p>
      <Code>{`import { toast, Toaster } from "anwyn/toast";
import "anwyn/toast.css";

<Toaster />

toast("Link copied");
toast.done("Album saved");
toast.failed("Couldn't save", { text: "You're offline." });`}</Code>

      <h3 className={h3}>Following work</h3>
      <Code>{`toast.follow(save(album), {
  busy: "Saving the album",
  done: (saved) => \`\${saved.count} photographs saved\`,
  failed: "Couldn't save the album",
});`}</Code>
      <p className={p}>It returns your promise, so you can still wait for it or catch its error.</p>

      <h3 className={h3}>Something to do about it</h3>
      <Code>{`toast("Photograph removed", {
  action: { label: "Undo", onPress: () => putBack(photo) },
});`}</Code>

      <h2 className={h2}>Options</h2>
      <PropsTable
        rows={[
          { name: "text", type: "ReactNode", optional: true, children: "A quieter line under the message." },
          { name: "action", type: "{ label, onPress }", optional: true, children: "A button. It closes the message." },
          {
            name: "status",
            type: '"plain" | "busy" | "done" | "failed"',
            default: '"plain"',
            children: "The mark beside it. A busy one stays until it's changed or closed.",
          },
          { name: "time", type: "number", default: "5000", children: "How long it stays, in milliseconds." },
          {
            name: "id",
            type: "string",
            optional: true,
            children: "Say something new with the same id and the message changes in place.",
          },
        ]}
      />
      <p className={p}>
        <C>toast</C> returns the id. <C>toast.close(id)</C> closes that message, and <C>toast.close()</C> all of them.
      </p>

      <h2 className={h2}>Toaster props</h2>
      <PropsTable
        rows={[
          {
            name: "place",
            type: '"bottom" | "bottom-right" | "top" | "top-right"',
            default: '"bottom-right"',
            children: "Where they show.",
          },
          { name: "label", type: "string", default: '"Messages"', children: "The list's name for screen readers." },
          { name: "closeLabel", type: "string", default: '"Close"', children: "The close buttons' name." },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: "Which palette it uses. Auto follows the visitor's system setting.",
          },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-toast-width", light: "23rem", dark: "23rem", children: "How wide a message is at most." },
          {
            name: "--anwyn-toast-edge",
            light: "1.25rem",
            dark: "1.25rem",
            children: "How far from the window's edge.",
          },
          { name: "--anwyn-toast-radius", light: "1.25rem", dark: "1.25rem", children: "Their corners." },
          { name: "--anwyn-toast-paper", light: "#ffffff", dark: "#232321", children: "Their face." },
          { name: "--anwyn-toast-ink", light: "#1e1e1e", dark: "#ededed", children: "The message." },
          { name: "--anwyn-toast-quiet", light: "#666666", dark: "#a1a1a1", children: "The line under it." },
          { name: "--anwyn-toast-done", light: "#2f7a50", dark: "#7cc99a", children: "The tick." },
          { name: "--anwyn-toast-failed", light: "#b5402f", dark: "#f0917f", children: "The mark when it failed." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Screen readers hear each message when it comes, without losing their place. The messages are a labelled region
        with real buttons, and swiping is only an extra. Don&apos;t put anything here that can&apos;t be missed: use a
        dialog for that.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Messages come, go and change at once.</p>
      <PhotoCredits files={["p1018.jpg", "p1015.jpg", "p15.jpg"]} />
    </DocPage>
  );
}
