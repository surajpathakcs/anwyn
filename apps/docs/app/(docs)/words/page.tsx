import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { WordsHero, WordsLines, WordsStatus } from "./demo";

const piece = pieces.find((x) => x.slug === "words") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Words">
        A word that changes as print, weather or a hand would change it. For the one word in a sentence that has more
        than one answer.
      </DocHeader>

      <WordsHero />

      <h2 className={h2}>Six ways to change</h2>
      <p className={p}>
        The board above is <C>flip</C>: every letter hangs on a hinge, falls by its own weight, and rattles as it lands.
        These are the others. Rest the mouse on a word to hold it, or tap it; another tap lets it go.
      </p>
      <WordsLines />

      <h2 className={h2}>A word from your app</h2>
      <p className={p}>Give it one string, and it changes whenever the string does.</p>
      <WordsStatus />

      <Blueprint slug="words">
        The upper half falls on its hinge. Its back is the lower half of the next letter.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="words" />
      <Code>{`import { Words } from "anwyn/words";
import "anwyn/words.css";

<h1>
  A room for <Words>{["writers", "walkers", "two", "the dog"]}</Words>
</h1>`}</Code>

      <h2 className={h2} id="props">
        Props
      </h2>
      <PropsTable
        rows={[
          {
            name: "children",
            type: "string | string[]",
            children: "One word, or several shown one after another. A few words together count as one.",
          },
          {
            name: "effect",
            type: '"flip" | "ink" | "sand" | "type" | "mark" | "scramble"',
            default: '"flip"',
            children: "What changes it. Each is loaded only when it's used.",
          },
          { name: "every", type: "number", default: "2.6", children: "How long each word rests, in seconds." },
          {
            name: "when",
            type: '"view" | "mount" | "hover"',
            default: '"view"',
            children:
              "Once it can be seen, at once, or a step each time the pointer or the focus comes to it or to the link it's in.",
          },
          {
            name: "loop",
            type: "boolean | number",
            default: "false",
            children:
              "Begin again after the last word. True goes through them three times and stays at the last; a number, that many times; Infinity never stops by itself.",
          },
          {
            name: "mark",
            type: '"under" | "around" | "over"',
            default: '"under"',
            children: 'Where the marker goes, with effect="mark".',
          },
          { name: "as", type: '"span" | "h1" to "h6" | ...', default: '"span"', children: "Which element to render." },
          {
            name: "label",
            type: "string",
            optional: true,
            children: "What a screen reader says instead: “writers, walkers, two or the dog”.",
          },
          {
            name: "labels",
            type: "{ pause, play }",
            optional: true,
            children: "What the button to pause them is called.",
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: "Light, dark, or your site's.",
          },
          { name: "ref", type: "Ref<HTMLElement>", optional: true, children: "The element." },
        ]}
      />
      <p className={p}>All other props go to the element.</p>

      <h2 className={h2}>The text around it</h2>
      <p className={p}>
        The line grows and shrinks softly with the word. Where a shorter word would let the next line climb up, the room
        for the longest one is kept, so nothing jumps. A board is always as long as its longest word and shows blanks
        after the others, as they do in stations. A phrase longer than its line wraps, and a board goes on in a second
        row; one word longer than the line has smaller letters. Keep them short all the same. In Arabic and other joined
        scripts a flap carries a whole word.
      </p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        The words take the font and colour of the text they&apos;re in. The board is <C>--anwyn-words-flap</C>,{" "}
        <C>--anwyn-words-letter</C> and <C>--anwyn-words-board</C>; the pens are <C>--anwyn-words-pen</C> and{" "}
        <C>--anwyn-words-highlighter</C>; and there are <C>--anwyn-words-sand</C> and <C>--anwyn-words-caret</C>.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        A screen reader hears all the words once, with commas, and never a letter. On the page it is text: select it and
        it holds still while you copy. Everyone can stop it: the mouse resting on it holds it, a tap holds it until the
        next, and the Tab key finds a button to pause it, unseen until then. In a link or a button there is room for
        neither: there the focus holds it, and a finger can&apos;t, so don&apos;t give it <C>Infinity</C>. In a status
        that must be heard, put a live region of your own.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>
        The first word stays, with its mark if it has one, so put the one that says most first. A word from your app
        still changes, at once.
      </p>
    </DocPage>
  );
}
