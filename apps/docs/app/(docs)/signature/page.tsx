import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { SignatureDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "signature") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Signature">
        A place to sign. Draw slowly, then quickly: the ink swells and thins as it would from a good pen.
      </DocHeader>

      <SignatureDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The line is thin when the hand is quick and fuller when it is slow, or follows the pressure of a real pen. A tap
        makes a dot. Undo takes back a stroke, and brings back a signature that was cleared.
      </p>
      <p className={p}>
        What you draw becomes a small SVG, cropped to the ink and drawn in <C>currentColor</C>. It can be typed instead,
        which also gives an SVG.
      </p>
      <p className={p}>
        An SVG is text, so a signature is a string of a few thousand characters: every curve of the ink, written down.
        That is 5 to 30 KB, less than a small photo, and it stays sharp at any size. Keep it in a text column.
      </p>

      <Blueprint slug="signature">One stroke: thin where the hand was quick, full where it was slow.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="signature" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Signature } from "anwyn/signature";
import "anwyn/signature.css";

<Signature label="Your signature" name="signature" required />`}</Code>
      <p className={p}>A handle gives the SVG or a picture of it:</p>
      <Code>{`const pad = useRef<SignatureHandle>(null);

<Signature label="Your signature" handle={pad} />;

const svg = pad.current?.toSVG();
const png = await pad.current?.toBlob({ width: 1200 });`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What is being signed." },
          { name: "name", type: "string", optional: true, children: "The name under which a form gets the SVG." },
          { name: "required", type: "boolean", default: "false", children: "Holds the form back until signed." },
          { name: "disabled", type: "boolean", default: "false", children: "Nothing can be changed." },
          {
            name: "onChange",
            type: "(signature: { svg, strokes } | null) => void",
            optional: true,
            children: "After each stroke, undo, clear or typed letter. A typed one has 0 strokes.",
          },
          { name: "typed", type: "boolean", default: "true", children: "Whether it may be typed instead." },
          { name: "weight", type: "number", default: "1", children: "How heavy the pen is, 0.5 to 3." },
          { name: "error", type: "string | null", optional: true, children: "What is wrong, beneath the pad." },
          {
            name: "labels",
            type: "Partial<SignatureLabels>",
            optional: true,
            children: "hint, undo, clear, type, draw, typed, signed(n), empty and required.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
          {
            name: "handle",
            type: "Ref<SignatureHandle>",
            optional: true,
            children: "clear(), undo(), toSVG() and toBlob({ width, type, colour }).",
          },
        ]}
      />
      <p className={p}>
        All other props go to the root <C>div</C>.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-signature-colour", light: "#262421", dark: "#eae7df", children: "Ink and words." },
          { name: "--anwyn-signature-quiet", light: "#6a665e", dark: "#a19d94", children: "Hint and buttons." },
          { name: "--anwyn-signature-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "The pad." },
          {
            name: "--anwyn-signature-edge",
            light: "#262421 at 16%",
            dark: "#eae7df at 20%",
            children: "The hairline and the line to sign on.",
          },
          { name: "--anwyn-signature-error", light: "#a8452f", dark: "#e08a72", children: "Errors." },
          { name: "--anwyn-signature-radius", light: "0.875em", dark: "0.875em", children: "The corners." },
          {
            name: "--anwyn-signature-font",
            light: "Segoe Script, Bradley Hand",
            dark: "the same",
            children: "The hand for a typed name.",
          },
        ]}
      />
      <p className={p}>The pad is as wide as its place, always 5 to 2, and the ink scales with it.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The pad is a picture that says &ldquo;Signed, 4 strokes&rdquo; or &ldquo;Not signed&rdquo;, and changes are
        spoken politely. Drawing needs a pointer, so &ldquo;Type it instead&rdquo; is the way by keyboard. Keep{" "}
        <C>typed</C> on unless you offer another. On the pad a finger draws rather than scrolls, and a second touch is
        ignored.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Cleared ink goes at once, and nothing fades or folds.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        A typed signature&apos;s SVG names the font and does not carry it, so another computer may show another hand.
        Use <C>toBlob</C> to keep the look. Its ink is dark unless you give a <C>colour</C>.
      </p>
    </DocPage>
  );
}
