import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { TourDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "tour") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Tour">
        Shows someone round your app, a step at a time. Press Show me round and follow the light.
      </DocHeader>

      <TourDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The page dims and a soft opening glides from one thing to the next, taking its shape. A card stands beside it,
        on whichever side has room, or at the lower edge on a phone.
      </p>
      <p className={p}>
        A thing out of sight is scrolled to first. One that has not appeared within a second is skipped. A step with{" "}
        <C>press</C> goes on when the visitor presses the thing itself.
      </p>

      <Blueprint slug="tour">One opening, 8 px bigger than the thing, and the card beside it.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="tour" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Tour } from "anwyn/tour";
import "anwyn/tour.css";

const [open, setOpen] = useState(false);

<Tour
  open={open}
  onOpenChange={setOpen}
  steps={[
    { target: "#search", title: "Find anyone", children: "Type a name." },
    { target: "#menu", title: "Settings", onEnter: () => openMenu() },
    { target: "#add", title: "Book someone in", press: true },
  ]}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "steps", type: "readonly TourStep[]", children: "The stops, in order." },
          { name: "open", type: "boolean", children: "Whether the tour is on." },
          {
            name: "onOpenChange",
            type: '(open: boolean, how: "done" | "left") => void',
            children: "Called to end the tour.",
          },
          { name: "step", type: "number", optional: true, children: "The step on show, if you keep it." },
          { name: "defaultStep", type: "number", default: "0", children: "The step it starts at." },
          {
            name: "onStepChange",
            type: "(step: number) => void",
            optional: true,
            children: "Another step is asked for.",
          },
          {
            name: "labels",
            type: "Partial<TourLabels>",
            optional: true,
            children: "next, back, done, close and count(n, of).",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the dialog. Each step takes these.</p>
      <PropsTable
        rows={[
          {
            name: "target",
            type: "string | RefObject<Element>",
            optional: true,
            children: "The thing. Without one the card stands in the middle.",
          },
          { name: "title", type: "string", children: "The card's heading." },
          { name: "children", type: "ReactNode", optional: true, children: "The card's words." },
          { name: "side", type: '"top" | "bottom" | "left" | "right"', optional: true, children: "If there is room." },
          { name: "onEnter", type: "() => void | Promise<void>", optional: true, children: "Runs before the step." },
          { name: "press", type: "boolean", default: "false", children: "Go on by pressing the thing." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-tour-paper", light: "#fdfcfa", dark: "#232320", children: "The card." },
          { name: "--anwyn-tour-ink", light: "#1f1e1b", dark: "#ecebe8", children: "Words and the Next button." },
          { name: "--anwyn-tour-quiet", light: "#67635b", dark: "#a19e96", children: "The step's text." },
          { name: "--anwyn-tour-edge", light: "#1f1e1b at 12%", dark: "#fff at 12%", children: "Hairlines." },
          { name: "--anwyn-tour-shade", light: "#14120f at 55%", dark: "#14120f at 66%", children: "The dimness." },
          { name: "--anwyn-tour-width", light: "20em", dark: "20em", children: "The card's width." },
          { name: "--anwyn-tour-radius", light: "1em", dark: "1em", children: "The card's corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It is a modal dialog. The heading takes the focus at each step, and the place, such as 2 of 5, is in its
        description. Right and Left move between steps, turned round in right to left text, and Escape leaves. Focus
        goes back where it was. On a <C>press</C> step the thing can be reached by Tab and the rest of the page cannot.
        A thing inside another open modal dialog cannot be pressed.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The opening and the card change places at once, and the tour only fades in and out.</p>
    </DocPage>
  );
}
