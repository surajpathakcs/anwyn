import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { DoorDemo, SignDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "color-picker") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Color picker">
        The colour under your finger, what it&apos;s called, and whether words can be read on it. Paint the door, and
        watch its lettering.
      </DocHeader>

      <DoorDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Press anywhere in the square and the thumb is there, ready to be dragged. It&apos;s a lens filled with the
        colour itself, and it grows under a finger so that you still see it. The rail beneath holds the hue, which stays
        where it was when the colour goes grey or black.
      </p>
      <p className={p}>
        Type a colour in any spelling: hex, rgb, hsl, oklch, or a name such as <C>tomato</C>. It&apos;s read as you
        type. What can&apos;t be read stays there with a nudge, and holds up the form until it&apos;s mended. Escape
        brings back the colour from before.
      </p>

      <Blueprint slug="color-picker">Saturation across, brightness up, and the lens where they meet.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="color-picker" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { ColorPicker } from "anwyn/color-picker";
import "anwyn/color-picker.css";

<ColorPicker
  label="Colour of the door"
  against="#fbfaf6"
  swatches={[
    { color: "#7a5a7e", label: "Heather" },
    { color: "#4c6a4e", label: "Moss" },
    { color: "#48596a", label: "Slate" },
  ]}
  onValueChange={setColour}
/>`}</Code>
      <p className={p}>
        <C>onValueChange</C> is called while the colour is dragged or typed, and <C>onValueCommitted</C> once that is
        done. Save in the second.
      </p>

      <h3 className={h3}>As a field</h3>
      <p className={p}>
        <C>ColorField</C> takes the same props. The value is typed in the field, and the swatch opens the picker beside
        it.
      </p>
      <Code>{`<ColorField
  label="The sign by the road"
  name="sign"
  defaultValue="#48596a"
  hint="As it is on the tin."
/>`}</Code>
      <SignDemo />

      <h3 className={h3}>In a form</h3>
      <p className={p}>
        With a <C>name</C>, both are sent with the form and go back with it on a reset. A form hears of a colour once
        it&apos;s let go, or as soon as what is typed can be read. A field can be empty, with{" "}
        <C>defaultValue=&quot;&quot;</C> or by clearing it, unless it&apos;s <C>required</C>.
      </p>

      <h2 className={h2}>Props</h2>
      <h3 className={h3}>Both</h3>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the colour is for." },
          {
            name: "value",
            type: "string",
            optional: true,
            children: "The colour, if you keep track of it yourself: hex, rgb, hsl or oklch.",
          },
          { name: "defaultValue", type: "string", default: '"#a8452f"', children: "The colour to start with." },
          {
            name: "onValueChange",
            type: "(value: string) => void",
            optional: true,
            children: "Called whenever it changes, also while it's dragged or typed.",
          },
          {
            name: "onValueCommitted",
            type: "(value: string) => void",
            optional: true,
            children: "Called once it's let go, or the typing is done.",
          },
          {
            name: "format",
            type: '"hex" | "rgb" | "hsl" | "oklch"',
            default: '"hex"',
            children: "How the colour you get back is written.",
          },
          { name: "alpha", type: "boolean", default: "false", children: "Adds a rail for opacity." },
          {
            name: "swatches",
            type: "(string | { color, label })[]",
            optional: true,
            children: "Ready colours, chosen with one press.",
          },
          {
            name: "against",
            type: "string",
            optional: true,
            children: "The colour of words that lie on this one. Shows their contrast.",
          },
          { name: "name", type: "string", optional: true, children: "The field's name in a form." },
          { name: "disabled", type: "boolean", default: "false", children: "Can't be changed, and isn't sent." },
          {
            name: "labels",
            type: "Partial<ColorPickerLabels>",
            optional: true,
            children: "Every word in it, and the function that names a colour.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <h3 className={h3}>ColorField</h3>
      <PropsTable
        rows={[
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath the field." },
          {
            name: "error",
            type: "string | null",
            optional: true,
            children: "What is wrong. It takes the hint's place.",
          },
          { name: "required", type: "boolean", default: "false", children: "The form can't be sent while it's empty." },
        ]}
      />
      <p className={p}>All other props go to the outer div.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        It&apos;s sized in em, so the font size scales it all. Give the root a width and the square follows.
      </p>
      <VarsTable
        rows={[
          { name: "--anwyn-color-ink", light: "#262421", dark: "#eae7df", children: "Words and focus outlines." },
          { name: "--anwyn-color-quiet", light: "#6a665e", dark: "#a19d94", children: "Quieter words." },
          { name: "--anwyn-color-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "The field." },
          { name: "--anwyn-color-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "Its hairline." },
          { name: "--anwyn-color-paper", light: "#fdfcfa", dark: "#2a2926", children: "The picker beside a field." },
          { name: "--anwyn-color-error", light: "#a8452f", dark: "#e08a72", children: "Errors, and low contrast." },
          { name: "--anwyn-color-success", light: "#3f6b4f", dark: "#8fbf9c", children: "Contrast that passes." },
          { name: "--anwyn-color-radius", light: "0.875em", dark: "0.875em", children: "Corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The square is two sliders for a screen reader, saturation and brightness, with one stop for Tab. Left and right
        change the first, up and down the second, by 1 or with Shift by 10. Page Up and Page Down move by 10, Home and
        End go to the ends. The rails take the same keys. Each says its value and the colour&apos;s name. Escape during
        a drag puts the colour back.
      </p>
      <p className={p}>
        Swatches are radio buttons, and the arrows go between them. The contrast is WCAG 2&apos;s: AA from 4.5, AAA from
        7, and large words only from 3. For a colour that can be seen through, it&apos;s the worse of white and black
        behind it. On touch only the square and the rails hold the page still.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The thumbs go straight to a colour you choose, and the picker opens at once.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        The button that takes a colour from the screen is only there in browsers with an <C>EyeDropper</C>, which today
        means Chrome and Edge on a computer. An <C>oklch</C> colour that sRGB can&apos;t show gets weaker until it can,
        and keeps its hue and lightness. Names can be typed, but <C>value</C> takes only the four formats.
      </p>
    </DocPage>
  );
}
