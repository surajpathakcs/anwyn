import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Letter } from "anwyn/letter";
import "anwyn/letter.css";
import {
  Blueprint,
  C,
  Code,
  DocHeader,
  DocPage,
  Install,
  PropsTable,
  VarsTable,
  Table,
  h2,
  h3,
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { metadataOf } from "@/content/seo";
import { ControlledDemo } from "./controlled-demo";
import { LetterPlayground } from "./playground";

const piece = pieces.find((x) => x.slug === "letter") ?? pieces[0];
export const metadata: Metadata = metadataOf("letter");

const serif = { "--anwyn-letter-font": "Georgia, 'Times New Roman', serif" } as CSSProperties;

export default function Page() {
  return (
    <DocPage>
      <DocHeader name={piece.name}>
        Your words in a letter folded in three and sealed with wax. As it scrolls into view the seal cracks and it
        opens, one fold at a time. Scroll back up and it folds itself again.
      </DocHeader>

      <p className="mt-16 text-center text-sm text-muted">Scroll down to the letter.</p>
      <div className="min-h-[40vh]" />
      <Letter seal="S" className="mx-auto mt-10" style={serif}>
        <p>Dear reader,</p>
        <p className="mt-4">
          Thank you for coming all this way down the page. I make small, careful things for the web, and I would love to
          hear what you are making.
        </p>
        <p className="mt-4">Write any time. I read every letter.</p>
        <p className="mt-6 italic">Suraj</p>
      </Letter>

      <Blueprint slug="letter">
        One sheet in three: the top third is 0.88 of the others, so the wax can sit on its edge and hold the packet
        shut. Bottom folds first; the seal opens with the top.
      </Blueprint>

      <h2 className={h2}>Playground</h2>
      <LetterPlayground />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The sheet is divided into thirds. The top third is 0.88 of the height of the other two, so the wax can sit on
        its free edge and hold the packet shut. Folded, you see the outside of the paper: the top flap, a thin strip of
        the bottom flap below it, and the seal across the join.
      </p>
      <p className={p}>
        Opening follows a real letter. The wax cracks along its jagged line, the top flap lifts toward you and lands
        flat, then the bottom third unfolds and settles with a small breath. Folding goes the other way: the bottom
        closes first, then the top comes down over it. Reverse mid-way and it turns around from where it is.
      </p>
      <p className={p}>
        The paper catches the light as it turns, and the standing flaps cast soft shadows on the middle. When it is open
        the two creases stay. It reserves its open height, so nothing on the page moves when it opens.
      </p>
      <p className={p}>
        Your content is always the real content: it stays in the page, readable by screen readers, and once open its
        links work and its text selects.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="letter" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Letter } from "anwyn/letter";
import "anwyn/letter.css";

<Letter seal="S">
  <p>Dear reader,</p>
  <p>Write any time.</p>
</Letter>
`}</Code>

      <h3 className={h3}>Controlled</h3>
      <p className={p}>
        Give it <C>open</C> and it moves only when that changes. Scrolling and focus then only call <C>onOpenChange</C>,
        and with no handler nothing else will open it.
      </p>
      <Code>{`
const [open, setOpen] = useState(false);

<Letter open={open} onOpenChange={setOpen}>...</Letter>
<button onClick={() => setOpen(!open)}>{open ? "Fold" : "Open"}</button>
`}</Code>
      <ControlledDemo />

      <h3 className={h3}>Stay open</h3>
      <p className={p}>
        By default it folds up again when you scroll back past it. <C>refold=&#123;false&#125;</C> keeps it open once
        opened.
      </p>
      <Code>{`<Letter refold={false}>...</Letter>`}</Code>

      <h3 className={h3}>No seal</h3>
      <p className={p}>
        <C>seal=&#123;false&#125;</C> leaves out the wax. The letter just lies folded.
      </p>
      <Code>{`<Letter seal={false}>...</Letter>`}</Code>

      <h3 className={h3}>Any length</h3>
      <p className={p}>
        The fold divides whatever height your content takes into thirds, so a longer letter works the same way.
      </p>
      <Letter seal="L" className="mx-auto mt-8" style={serif}>
        <p>First, thank you.</p>
        <p className="mt-4">
          The fold is measured in percentages of the sheet, so it does not care how many lines you write.
        </p>
        <p className="mt-4">If an image loads late and the letter grows, the folds follow, even while it is turning.</p>
        <p className="mt-4">
          Very tall letters work too. In development, a warning tells you when the packet will be taller than it is
          wide.
        </p>
      </Letter>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "children",
            type: "ReactNode",
            children: "What is written in the letter. It sets the letter's height.",
          },
          {
            name: "seal",
            type: "string | false",
            default: '""',
            children:
              'Up to two characters pressed into the wax. "" leaves the wax plain; false leaves the letter unsealed.',
          },
          {
            name: "open",
            type: "boolean",
            default: "undefined",
            children: "Whether the letter is open. Give it to control the letter yourself, with onOpenChange.",
          },
          {
            name: "defaultOpen",
            type: "boolean",
            default: "false",
            children: "Whether it starts open when you do not control it.",
          },
          {
            name: "onOpenChange",
            type: "(open: boolean) => void",
            default: "undefined",
            children:
              "Called when the letter wants to open or fold: it scrolls into place, scrolls back away, or focus moves into it.",
          },
          {
            name: "refold",
            type: "boolean",
            default: "true",
            children: "Whether it folds itself up again when you scroll back up past it.",
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children:
              "Which palette the paper and wax use. Auto follows your site's own switch, or else the visitor's system.",
          },
        ]}
      />
      <p className={p}>
        All other props go to the root <C>div</C>.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-letter-width",
            light: "28rem",
            children: "The letter's width. Never wider than its container.",
          },
          { name: "--anwyn-letter-min-height", light: "16rem", children: "Shortest sheet." },
          { name: "--anwyn-letter-pad", light: "clamp(1.25rem, 7cqi, 2.25rem)", children: "Margins of the page." },
          { name: "--anwyn-letter-paper", light: "#f7f3ea", dark: "#dcd5c7", children: "The writing side." },
          {
            name: "--anwyn-letter-back",
            light: "#ece6d8",
            dark: "#cfc8b9",
            children: "The outside of the folded packet.",
          },
          { name: "--anwyn-letter-ink", light: "#2c2a26", children: "Text colour inside." },
          { name: "--anwyn-letter-font", light: "inherit", children: "Font inside." },
          { name: "--anwyn-letter-wax", light: "#8e2b22", dark: "#7a241d", children: "Sealing wax." },
          {
            name: "--anwyn-letter-shade",
            light: "rgb(38 30 22)",
            children: "Shade on faces turned from the light, and cast shadows.",
          },
          { name: "--anwyn-letter-light", light: "rgb(255 252 244)", children: "Light on faces turned toward it." },
          { name: "--anwyn-letter-crease", light: "rgb(38 30 22 / 0.09)", children: "The two fold lines." },
          {
            name: "--anwyn-letter-drop",
            light: "0 1px 1px rgb(38 30 22 / 0.08), 0 10px 26px -12px rgb(38 30 22 / 0.32)",
            dark: "0 1px 1px rgb(0 0 0 / 0.3), 0 12px 30px -12px rgb(0 0 0 / 0.7)",
            children: "The paper's shadow on the page.",
          },
          { name: "--anwyn-letter-perspective", light: "1800px", children: "Depth of the folding." },
          { name: "--anwyn-letter-grain", light: "paper noise (SVG)", children: "Paper texture. none for flat paper." },
        ]}
      />
      <p className={p}>
        The paper stays light in the dark scheme on purpose: it is a physical sheet. The dark defaults dim it so it does
        not glare. The letter is as wide as <C>--anwyn-letter-width</C> but never wider than its container, and the seal
        and margins scale with it.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The letter is read once, in full, as written, whatever the fold. The real content is never hidden from assistive
        technology; the two folded copies and the middle paper are <C>aria-hidden</C> and inert. Nothing is announced on
        opening or folding. The root has no role or name of its own. It opens when focus moves into it, so someone
        tabbing to a link inside never lands on something hidden.
      </p>
      <Table
        head={["Input", "Result"]}
        rows={[
          ["Scroll it into view", "Seal cracks, top flap lifts, bottom unfolds. About 2 seconds."],
          ["Scroll back up past it", "Bottom folds, then top. About 1.6 seconds."],
          ["Tab into a link inside", "It opens."],
          ["Touch", "No gestures of its own; it opens from scrolling."],
        ]}
      />

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The letter lies open and flat on the page with its two creases, the paper grain and a soft shadow: a letter that
        has been read and laid down. There is no wax, nothing moves and nothing opens on scroll. The content is fully
        live. The same open form shows when scripts do not run.
      </p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        While folded, your content is also drawn twice as an inert picture inside the flaps. Avoid <C>id</C>s,
        autoplaying media and effects with side effects inside a letter. Rendering cost is the content&apos;s, three
        times.
      </p>
      <p className={p}>
        A controlled letter with no <C>onOpenChange</C> only moves when its <C>open</C> prop changes. Frames run only
        during the two seconds a fold moves; idle, the letter costs nothing.
      </p>
    </DocPage>
  );
}
