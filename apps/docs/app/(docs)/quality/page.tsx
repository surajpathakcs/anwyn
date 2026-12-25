import type { Metadata } from "next";
import Link from "next/link";
import { DocPage, Table, h2, p } from "@/components/doc";
import { facts, kB } from "@/content/facts";
import { pieceOf } from "@/content/groups";
import { pieces, type Slug } from "@/content/pieces";

export const metadata: Metadata = {
  title: "How it's checked",
  description: "What every component is held to, how that is tested, and what hasn't been tried yet.",
};

const number = (value: number) => value.toLocaleString("en-GB");

function PieceLink({ slug }: { slug: Slug }) {
  return (
    <Link
      href={`/${slug}`}
      className="underline decoration-rule underline-offset-4 transition-colors hover:decoration-current"
    >
      {pieceOf(slug).name}
    </Link>
  );
}

export default function QualityPage() {
  const { tests } = facts;
  return (
    <DocPage>
      <h1 className="text-4xl font-medium tracking-tight">How it&apos;s checked</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        What every component is held to, how that is tested, and what hasn&apos;t been tried yet. The numbers are
        measured from the code each time these docs are built.
      </p>

      <h2 className={h2}>What each one must do</h2>
      <ul className="mt-4 list-disc space-y-3 pl-5 leading-7 text-foreground/85 marker:text-muted">
        <li>Work by keyboard wherever it works by mouse or touch, and never lose your place.</li>
        <li>Keep still for people who ask their system for less motion.</li>
        <li>Stand alone, with no package but React and no provider around your app.</li>
        <li>Draw on the server without errors, so it can be used in Next.js and others like it.</li>
        <li>Take your content, your words for screen readers and your colours.</li>
      </ul>
      <p className={p}>Each component&apos;s page says how it does this, under Accessibility and Reduced motion.</p>

      <h2 className={h2}>The tests</h2>
      <p className={p}>
        There are {number(facts.allTests)} for {pieces.length} components. Each page shows how many are that
        component&apos;s own.
      </p>
      <Table
        head={["Kind", "How many", "What it proves"]}
        rows={[
          ["Logic", number(tests.logic), "Dates, sums, movement and text come out right."],
          ["Server", number(tests.server), "It draws where there is no browser."],
          ["Behaviour", number(tests.page), "Keys, focus, names for screen readers, and tidying up after itself."],
          ["Browser", number(tests.browser), "Real presses, drags and scrolls, in a real browser."],
        ]}
      />
      <p className={p}>
        The browser tests run in Chrome. The everyday components are also run in Firefox and in WebKit, the engine
        inside Safari.
      </p>

      <h2 className={h2}>Size</h2>
      <p className={p}>
        Half of the components are {kB(facts.middle)} or less. The smallest is <PieceLink slug={facts.smallest.slug} />,
        at {kB(facts.smallest.size)}, and the largest is <PieceLink slug={facts.largest.slug} />, at{" "}
        {kB(facts.largest.size)}.
      </p>
      <p className={p}>
        That is what one component adds to an app that has React already: its code and its stylesheet, minified and
        gzipped. Two together often weigh less than their sum, because they share small parts. Pictures that a component
        fetches later, such as the photographs on the <PieceLink slug="globe" />, are not counted.
      </p>

      <h2 className={h2}>Not tried yet</h2>
      <p className={p}>You should know these before you rely on it.</p>
      <ul className="mt-4 list-disc space-y-3 pl-5 leading-7 text-foreground/85 marker:text-muted">
        <li>Safari itself, on a Mac or an iPhone. WebKit is close to it, but not the same.</li>
        <li>A real phone of any kind. Touch is tested in a desktop browser that behaves like one.</li>
        <li>
          A real screen reader. Names, roles and announcements are tested in code, but nobody has listened to them.
        </li>
        <li>
          Text pasted from real copies of Word, Google Docs and Excel into the <PieceLink slug="editor" />. The tests
          use samples written by hand.
        </li>
      </ul>
      <p className={p}>
        This is version {facts.version}. Until 1.0, a prop may still change its name between versions.
      </p>
    </DocPage>
  );
}
