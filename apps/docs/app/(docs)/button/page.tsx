import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "anwyn/button";
import "anwyn/button.css";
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
import { ButtonGallery } from "./gallery";
import { ButtonPlayground } from "./playground";

const piece = pieces.find((x) => x.slug === "button") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Button">
        Eleven buttons worth pressing, all with one body: an edge that catches the light, a press you can feel, and
        motion you can change your mind about halfway.
      </DocHeader>

      <ButtonGallery />

      <Blueprint slug="button">
        The words, the ring and the tick share one place, so the button stays the size its words made it. Quick work
        never shows the ring; slower work shows it long enough to be read.
      </Blueprint>

      <h2 className={h2}>Playground</h2>
      <ButtonPlayground />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        It goes down the moment you press it, and springs back when you let go. A thin light on its edge follows the
        mouse. Its highlight and its shade are mixed from its own colour, so it looks right in any colour you give it.
      </p>
      <p className={p}>
        Return a promise from <C>onClick</C> and the button shows the work. A ring turns while it runs, then closes
        around a tick, or around a mark if it failed. The ring lasts exactly as long as your request does, and work
        under 150 ms never shows one. You don&apos;t keep a loading state, and a double click can&apos;t send things
        twice.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="button" />
      <Code>{`import { Button } from "anwyn/button";`}</Code>

      <h2 className={h2} id="usage">
        Usage
      </h2>
      <Code>{`<Button onClick={() => saveProfile()}>Save changes</Button>`}</Code>
      <p className={p}>
        <C>saveProfile</C> returns a promise, so the button follows it. If it returns nothing, it&apos;s an ordinary
        button. A rejected promise shows the mark, and the error still reaches your error reporting.
      </p>

      <h3 className={h3}>Roll</h3>
      <p className={p}>
        For the one big invitation on a page. Its letters roll in turn, the arrow flies through, and the disc floods the
        button. Pass <C>icon</C> to change the arrow. Languages whose letters join up roll as one piece.
      </p>
      <Code>{`<RollButton href="/contact">Start a project</RollButton>`}</Code>

      <h3 className={h3}>Liquid</h3>
      <p className={p}>
        Its arrow draws away in a drop, on a neck that thins and snaps, and flows back when you leave. The outline is
        drawn from arcs, so it stays sharp at any size. Pass <C>icon</C> to change the arrow.
      </p>
      <Code>{`<LiquidButton href="/visit">Come on in</LiquidButton>`}</Code>

      <h3 className={h3}>Pour</h3>
      <p className={p}>
        An outline that fills with ink from the side you come from. Its words change colour just where the ink has
        reached, and it runs out where you leave. A press sends a ring through it. The words are drawn twice, once in
        each colour, so leave out anything with an <C>id</C>.
      </p>
      <Code>{`<PourButton href="/contact">Start a project</PourButton>`}</Code>

      <h3 className={h3}>Magnetic</h3>
      <p className={p}>
        <C>reach</C> is how near the mouse has to come, in pixels. <C>strength</C> is how far the button follows it.
      </p>
      <Code>{`<MagneticButton strength={0.25} reach={48}>Get in touch</MagneticButton>`}</Code>

      <h3 className={h3}>Hold</h3>
      <p className={p}>
        For what can&apos;t be undone, in place of an &quot;Are you sure?&quot; box. Start its words with &quot;Hold
        to&quot;, so people know. Let go early and it drains and says &quot;Keep holding&quot;. Return a promise from{" "}
        <C>onConfirm</C> and it shows the work.
      </p>
      <Code>{`<HoldButton hold={1200} onConfirm={() => deleteProject()}>Hold to delete</HoldButton>`}</Code>

      <h3 className={h3}>Slide</h3>
      <p className={p}>For a moment worth meaning, such as paying. The knob becomes the ring, then the tick.</p>
      <Code>{`<SlideButton onConfirm={() => pay()}>Slide to pay</SlideButton>`}</Code>

      <h3 className={h3}>Glass</h3>
      <p className={p}>
        For photographs and video. It&apos;s clear in the middle, and its rim bends what&apos;s behind it the way a
        thick pane does. Only Chrome, Edge and their relatives can bend a page like that; in Safari and Firefox the
        glass is frosted instead. On a plain background there is nothing to see through, so use another.
      </p>
      <Code>{`<GlassButton href="/book">Book a stay</GlassButton>`}</Code>

      <h3 className={h3}>Morph</h3>
      <p className={p}>
        An icon that turns into another: <C>menu</C> to close, <C>play</C> to pause, <C>copy</C> to a tick, <C>plus</C>{" "}
        to minus. You keep the state.
      </p>
      <Code>{`<MorphButton icon="play" label="Play" pressed={playing} onClick={() => setPlaying(!playing)} />`}</Code>

      <h3 className={h3}>Like</h3>
      <p className={p}>
        A heart that fills and lets a few petals go when it&apos;s pressed. You keep the state and the number. Set{" "}
        <C>--anwyn-button-like</C> to change its colour.
      </p>
      <Code>{`<LikeButton liked={liked} onLikedChange={setLiked} count={liked ? 129 : 128} />`}</Code>

      <h3 className={h3}>Expand</h3>
      <p className={p}>
        An icon that opens to exactly the width of its words. On touch screens, where nothing can be pointed at, it
        stays open.
      </p>
      <Code>{`<ExpandButton icon={<HeartIcon />}>Like</ExpandButton>`}</Code>

      <h3 className={h3}>Three variants</h3>
      <Code>{`<Button>Publish</Button>
<Button variant="soft">Preview</Button>
<Button variant="plain">Cancel</Button>`}</Code>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button>Publish</Button>
        <Button variant="soft">Preview</Button>
        <Button variant="plain">Cancel</Button>
      </div>

      <h3 className={h3}>In a form</h3>
      <p className={p}>
        With <C>type=&quot;submit&quot;</C> inside a form with an action, the ring shows while the action runs.
      </p>
      <Code>{`<form action={subscribe}>
  <input name="email" type="email" required />
  <Button type="submit">Subscribe</Button>
</form>`}</Code>

      <h3 className={h3}>As a link</h3>
      <p className={p}>
        Give it an <C>href</C> and it&apos;s a real link.
      </p>
      <Code>{`<Button href="/pricing">See pricing</Button>`}</Code>
      <p className={p}>
        To move between pages with your router&apos;s own link, without a full reload, hand that link to <C>render</C>.
        It works in server components too.
      </p>
      <Code>{`import Link from "next/link";
import { Button } from "anwyn/button";

<Button variant="soft" render={<Link href="/components" />}>
  All components
</Button>`}</Code>
      <div className="mt-6">
        <Button variant="soft" render={<Link href="/components" />}>
          All components
        </Button>
      </div>

      <h3 className={h3}>Your own state</h3>
      <p className={p}>
        If a query library already tracks the work, pass its state as <C>status</C>.
      </p>
      <Code>{`<Button status={mutation.isPending ? "busy" : "idle"} onClick={() => mutation.mutate()}>
  Save changes
</Button>`}</Code>

      <h3 className={h3}>Size and shape</h3>
      <p className={p}>
        Everything is measured from the font size, so changing that changes the whole button. A class can also change
        its corners.
      </p>
      <Code>{`<Button className="text-xs">Small</Button>
<Button>Default</Button>
<Button className="text-xl">Large</Button>
<Button className="rounded-full">Round</Button>
<Button className="w-full">Full width</Button>`}</Code>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button className="text-xs">Small</Button>
        <Button>Default</Button>
        <Button className="text-xl">Large</Button>
        <Button className="rounded-full">Round</Button>
      </div>
      <div className="mt-3">
        <Button className="w-full">Full width</Button>
      </div>

      <h2 className={h2}>Props</h2>
      <p className={p}>
        These are for <C>Button</C>. The others take what their examples above show, plus everything a button takes.
        Roll, Liquid, Pour, Magnetic, Glass and Expand can be links too.
      </p>
      <PropsTable
        rows={[
          {
            name: "children",
            type: "ReactNode",
            children: "The words, with an icon before or after them if you like. An svg is sized to the text.",
          },
          {
            name: "onClick",
            type: "(event) => unknown",
            optional: true,
            children: "Called when it's pressed. Return a promise and the button shows the work.",
          },
          {
            name: "variant",
            type: '"solid" | "soft" | "plain"',
            default: '"solid"',
            children: "How much it asks to be pressed.",
          },
          {
            name: "status",
            type: '"idle" | "busy" | "done" | "failed"',
            optional: true,
            children: "The status to show, if you track the work yourself.",
          },
          {
            name: "labels",
            type: "{ busy?, done?, failed? }",
            default: '"Working", "Done", "Failed"',
            children: "What screen readers hear when the status changes.",
          },
          { name: "href", type: "string", optional: true, children: "Makes it a link. A link has no status." },
          {
            name: "render",
            type: "ReactElement",
            optional: true,
            children: "Your router's finished link, in place of href. Works from a server component.",
          },
          {
            name: "as",
            type: "ElementType",
            default: '"a"',
            children: "The component the link is rendered with. In a server component, use render.",
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: "Which palette it uses. Auto follows your site's own switch, or else the visitor's system.",
          },
        ]}
      />
      <p className={p}>
        <C>SlideButton</C> takes <C>status</C> too. The knob waits at the end while it&apos;s <C>busy</C> or <C>done</C>{" "}
        and goes home otherwise, so a form can send it back when a field is wrong.
      </p>
      <p className={p}>
        All other props go to the button or the link, <C>ref</C> included. <C>type</C> is <C>button</C> unless you say
        otherwise, so it never submits a form by accident.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-button-color",
            light: "#171717",
            dark: "#ededed",
            children: "Its face. For soft and plain, also its words.",
          },
          { name: "--anwyn-button-ink", light: "#ffffff", dark: "#171717", children: "The words on a solid button." },
          { name: "--anwyn-button-height", light: "2.75em", dark: "2.75em", children: "Its least height." },
          { name: "--anwyn-button-pad", light: "1.2em", dark: "1.2em", children: "The space beside the words." },
          { name: "--anwyn-button-fill", light: "#a8452f", dark: "#a8452f", children: "What fills a Hold button." },
          { name: "--anwyn-button-ring", light: "its colour", dark: "its colour", children: "The focus ring." },
        ]}
      />
      <p className={p}>
        The button carries <C>data-anwyn-state</C>: <C>idle</C>, <C>busy</C>, <C>done</C> or <C>failed</C>.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s a native button or link, so the keyboard works as people expect. While it&apos;s busy it&apos;s marked
        as disabled but keeps the focus, so nobody loses their place. Screen readers hear &quot;Working&quot;, then
        &quot;Done&quot; or &quot;Failed&quot;.
      </p>
      <p className={p}>
        On touch screens it can be tapped within 44 pixels, however small it&apos;s drawn. In high contrast mode it has
        a real border.
      </p>

      <p className={p}>
        Hold works with the space bar and Enter, and Slide&apos;s knob is a button you can press. Screen readers and
        voice control can&apos;t hold or drag, so for them a press is enough: if a mistake would be serious, make it
        possible to undo.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The magnet stops pulling, Pour fills in one go and changes happen at once. Hold still fills, because that&apos;s
        how you know to keep holding.
      </p>
      <p className={p}>
        Nothing sinks, turns or shakes. The words are swapped for a still ring, then the tick or the mark, and then come
        back.
      </p>
      <PhotoCredits files={["p1018.jpg"]} />
    </DocPage>
  );
}
