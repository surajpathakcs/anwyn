import type { Metadata } from "next";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Blueprint, C, Code, DocHeader, DocPage, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { ButtonDemo } from "./demo";
import { LinkButton } from "./link-button";
import { ButtonPlayground } from "./playground";

const piece = pieces.find((x) => x.slug === "button") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Button">
        The everyday button, made with care. Move along its edge, press and hold it, then let it do some work.
      </DocHeader>

      <ButtonDemo />

      <Blueprint slug="button">
        The words, the ring and the tick share one place, so the button stays the size its words made it. Quick work
        never shows the ring; slower work shows it long enough to be read.
      </Blueprint>

      <h2 className={h2}>Playground</h2>
      <ButtonPlayground />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        It sinks the moment you press it, and springs back when you let go. A thin light on its edge follows the mouse.
        Its highlight and its shade are mixed from its own colour, so it looks right in any colour you give it.
      </p>
      <p className={p}>
        Return a promise from <C>onClick</C> and the button shows the work. A ring turns while it runs, then closes
        around a tick, or around a mark if it failed. You don&apos;t keep a loading state, and a double click can&apos;t
        send things twice.
      </p>

      <h2 className={h2}>Install</h2>
      <Code>npm i anwyn</Code>
      <Code>{`import { Button } from "anwyn/button";
import "anwyn/button.css";`}</Code>

      <h2 className={h2} id="usage">
        Usage
      </h2>
      <Code>{`<Button onClick={() => saveProfile()}>Save changes</Button>`}</Code>
      <p className={p}>
        <C>saveProfile</C> returns a promise, so the button follows it. If it returns nothing, it&apos;s an ordinary
        button. A rejected promise shows the mark, and the error still reaches your error reporting.
      </p>

      <h3 className={h3}>Three tones</h3>
      <Code>{`<Button>Publish</Button>
<Button tone="soft">Preview</Button>
<Button tone="plain">Cancel</Button>`}</Code>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button>Publish</Button>
        <Button tone="soft">Preview</Button>
        <Button tone="plain">Cancel</Button>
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
        Give it an <C>href</C> and it&apos;s a real link. To use your router&apos;s link, pass it with <C>as</C>. In
        Next.js, do that once in a client file and use the result anywhere, server components included.
      </p>
      <Code>{`"use client";

import Link from "next/link";
import { Button, type LinkButtonProps } from "anwyn/button";

export const LinkButton = (props: LinkButtonProps) => <Button as={Link} {...props} />;`}</Code>
      <Code>{`<LinkButton href="/" tone="soft">All components</LinkButton>`}</Code>
      <div className="mt-6">
        <LinkButton href="/" tone="soft">
          All components
        </LinkButton>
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
            children: "Called when it's pressed. Return a promise and the button shows the work.",
          },
          {
            name: "tone",
            type: '"solid" | "soft" | "plain"',
            default: '"solid"',
            children: "How much it asks to be pressed.",
          },
          {
            name: "status",
            type: '"idle" | "busy" | "done" | "failed"',
            children: "The status to show, if you track the work yourself.",
          },
          {
            name: "labels",
            type: "{ busy?, done?, failed? }",
            default: '"Working", "Done", "Failed"',
            children: "What screen readers hear when the status changes.",
          },
          { name: "href", type: "string", children: "Makes it a link. A link has no status." },
          { name: "as", type: "ElementType", default: '"a"', children: "The component to render the link with." },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: "Which palette it uses. Auto follows the visitor's system setting.",
          },
        ]}
      />
      <p className={p}>
        All other props go to the button or the link, <C>ref</C> included. <C>type</C> is <C>button</C> unless you say
        otherwise, so it never submits a form by accident.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          {
            name: "--anwyn-button-colour",
            light: "#262421",
            dark: "#eae7df",
            children: "Its face. For soft and plain, also its words.",
          },
          { name: "--anwyn-button-ink", light: "#fbfaf6", dark: "#1b1a17", children: "The words on a solid button." },
          { name: "--anwyn-button-height", light: "2.75em", dark: "2.75em", children: "Its least height." },
          { name: "--anwyn-button-pad", light: "1.2em", dark: "1.2em", children: "The space beside the words." },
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

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        Nothing sinks, turns or shakes. The words are swapped for a still ring, then the tick or the mark, and then come
        back.
      </p>
    </DocPage>
  );
}
