import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { PostDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "swipe-row") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Swipe row">
        A row of a list with things to do beneath it. Drag it aside with a finger or a mouse, or all the way across to
        do the outermost one.
      </DocHeader>

      <PostDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The actions are uncovered at the pace of your finger, each in turn. Let go past half of them, or with a flick,
        and the row stays open. Past a little over half the row, the outermost action takes the whole space, and letting
        go there does it.
      </p>
      <p className={p}>
        One row is open at a time. A press elsewhere, Escape or a little scrolling closes it. Two fingers sideways on a
        trackpad open it too, but never do an action.
      </p>

      <Blueprint slug="swipe-row">Closed, open, and swiped all the way.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="swipe-row" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { SwipeRow } from "anwyn/swipe-row";
import "anwyn/swipe-row.css";

<SwipeRow
  start={[{ id: "keep", label: "Keep", colour: "good", onSelect: keep }]}
  end={[
    { id: "later", label: "Later", onSelect: later },
    { id: "delete", label: "Delete", colour: "danger", onSelect: remove },
  ]}
>
  <Message />
</SwipeRow>`}</Code>

      <h3 className={h3}>After a full swipe</h3>
      <p className={p}>
        The row leaves, its height folds away, and then <C>onSelect</C> is called. Remove the row there. If it is still
        there 400 ms after <C>onSelect</C>, and any promise it returns, has finished, it comes back.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "children", type: "ReactNode", children: "The row." },
          {
            name: "start",
            type: "{ id, label, icon?, onSelect, colour? }[]",
            optional: true,
            children: "Actions at the start, in reading order. The first is the outermost.",
          },
          {
            name: "end",
            type: "{ id, label, icon?, onSelect, colour? }[]",
            optional: true,
            children: "Actions at the end. The last is the outermost.",
          },
          {
            name: "full",
            type: "boolean",
            default: "true",
            children: "A swipe most of the way across does the outermost action.",
          },
          { name: "labels", type: "{ more? }", default: '"More actions"', children: "The three dots button." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        An action&apos;s <C>colour</C> is <C>&quot;neutral&quot;</C> (the default), <C>&quot;good&quot;</C> or{" "}
        <C>&quot;danger&quot;</C>. All other props go to the root, and so do className and ref.
      </p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        The row needs a solid background over its actions. Set the paper to the colour of your list. Sizes are in em.
      </p>
      <VarsTable
        rows={[
          { name: "--anwyn-swipe-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-swipe-paper", light: "#fdfcfa", dark: "#2a2926", children: "The row." },
          { name: "--anwyn-swipe-neutral", light: "#6a665e", dark: "#a19d94", children: "A neutral action." },
          { name: "--anwyn-swipe-good", light: "#3f6b4f", dark: "#8fbf9c", children: "A good action." },
          { name: "--anwyn-swipe-danger", light: "#a8452f", dark: "#e08a72", children: "A dangerous one." },
          { name: "--anwyn-swipe-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on actions." },
          { name: "--anwyn-swipe-action", light: "4.75em", dark: "4.75em", children: "An action's width." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        A three dots button appears at the end of the row on hover and on focus. It opens the actions at the end, which
        Tab then reaches. Where there are actions at both ends, the left and right arrows on that button open the side
        the row would move to uncover. Escape closes. The actions can only be focused and read while they are open. On a
        touch screen a vertical swipe still scrolls the page.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The row follows your finger, then goes straight to where it rests. A row that leaves is gone at once.
      </p>
    </DocPage>
  );
}
