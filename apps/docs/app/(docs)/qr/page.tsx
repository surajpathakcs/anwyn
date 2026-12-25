import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { CardDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "qr") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="QR code">
        A code that can be read, whatever you do to its looks. Point a phone at this one.
      </DocHeader>

      <CardDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The code is worked out here, with no service and no other package, and drawn as one SVG path, so it&apos;s sharp
        at any size and already there in the server&apos;s HTML. Round joins neighbouring modules into soft shapes and
        leaves the middle of every module where a scanner looks for it.
      </p>
      <p className={p}>
        A <C>picture</C> gets a square of its own in the middle, under a quarter of the code&apos;s width, and the
        correction goes up to make good what it hides. If the colours are too alike to scan, or light on dark,
        you&apos;re told in development.
      </p>

      <Blueprint slug="qr">Three corners to find it by, a clear margin, and room in the middle.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="qr" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { QR, toSVG } from "anwyn/qr";
import "anwyn/qr.css";

<QR value="https://example.com/menu" />
<QR value={link} shape="round" colour="#2f4a3a" picture="/mark.png" label="The menu" />

// A whole SVG file, to save or print.
const file = toSVG({ value: link, shape: "round" });`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "value", type: "string", children: "What the code says. Up to 2,953 bytes, or 7,089 digits." },
          {
            name: "level",
            type: '"L" | "M" | "Q" | "H"',
            default: '"M"',
            children: "Bears about 7, 15, 25 or 30% damage. With a picture it's H, or Q if H has no room.",
          },
          { name: "shape", type: '"square" | "round"', default: '"square"', children: "How the modules are drawn." },
          { name: "colour", type: "string", optional: true, children: "The code's colour." },
          { name: "ground", type: "string", optional: true, children: "What it's printed on." },
          { name: "picture", type: "string", optional: true, children: "A picture for the middle, as a URL." },
          { name: "label", type: "string", default: '"QR code:" and the value', children: "Its name, spoken." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the root element. <C>toSVG</C> takes the same, without the root&apos;s own, and returns a
        string. It throws a <C>RangeError</C> if the value is too long; <C>QR</C> says so in its place instead.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-qr-size", light: "12rem", dark: "12rem", children: "Its width and height." },
          { name: "--anwyn-qr-colour", light: "#1b1a17", dark: "#1b1a17", children: "The code." },
          { name: "--anwyn-qr-ground", light: "#fdfcf9", dark: "#e4e1d8", children: "The paper." },
          { name: "--anwyn-qr-edge", light: "faint", dark: "none", children: "A hairline round the paper." },
        ]}
      />
      <p className={p}>
        It stays dark on light in a dark theme, on paper turned down a little: many scanners can&apos;t read it the
        other way round.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s one picture with a name. Someone who can&apos;t point a camera at it needs the link as well, so put it
        beside the code.
      </p>
    </DocPage>
  );
}
