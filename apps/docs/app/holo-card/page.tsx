import type { Metadata } from "next";
import type { ReactNode } from "react";
import { HoloCard, HoloHand, HoloScreen } from "anwyn/holo-card";
import "anwyn/holo-card.css";

export const metadata: Metadata = {
  title: "Holo card",
  description: "Holographic trading cards with your content on them, alone or as a hand you can hold up.",
};

function Code({ children }: { children: string }) {
  return (
    <pre className="my-6 overflow-x-auto rounded-lg bg-code px-5 py-4 font-mono text-[13px] leading-6">
      <code>{children.trim()}</code>
    </pre>
  );
}

function C({ children }: { children: ReactNode }) {
  return <code className="rounded bg-code px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>;
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="my-6 overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="text-muted">
          <tr className="border-b border-rule">
            {head.map((h) => (
              <th key={h} className="py-2 pr-6 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-rule align-top">
              {row.map((cell, j) => (
                <td key={j} className="py-3 pr-6 leading-6">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const h2 = "mt-20 text-2xl font-medium tracking-tight";
const h3 = "mt-10 text-lg font-medium tracking-tight";
const p = "mt-4 leading-7 text-foreground/85";

/* Sample data. In your app this comes from wherever your content lives. */
const plants = [
  {
    id: "moss",
    name: "Moss",
    kind: "Ground",
    glyph: "☘",
    art: "radial-gradient(circle at 30% 25%, #c8f7a0, transparent 45%), linear-gradient(135deg, #0d2b1a, #2f7a4a 50%, #9be36b)",
    tone: "#b9f59a",
    about: "Holds water like a sponge and softens every stone it finds.",
    tags: ["Shade", "Damp", "Slow", "Evergreen"],
  },
  {
    id: "fern",
    name: "Fern",
    kind: "Understory",
    glyph: "✾",
    art: "radial-gradient(circle at 75% 20%, #e6ffb0, transparent 40%), linear-gradient(160deg, #123b2a, #3f8f5c 55%, #c9e86a)",
    tone: "#d6f28a",
    about: "Unrolls each frond from a tight spiral, older than flowers.",
    tags: ["Shade", "Fronds", "Spores"],
  },
  {
    id: "rose",
    name: "Rose",
    kind: "Bloom",
    glyph: "❀",
    art: "radial-gradient(circle at 25% 80%, #7b3bf2, transparent 45%), linear-gradient(140deg, #f43f8e, #ff7a3d 55%, #ffae5c)",
    tone: "#ffb27a",
    about: "Petals in a spiral, a little more than three and a half to a turn.",
    tags: ["Sun", "Scent", "Thorns", "Summer"],
  },
  {
    id: "iris",
    name: "Iris",
    kind: "Bloom",
    glyph: "✿",
    art: "radial-gradient(circle at 70% 75%, #f43f8e, transparent 40%), linear-gradient(150deg, #1a1466, #3b32e8 50%, #7b3bf2)",
    tone: "#9ea2ff",
    about: "Named for the rainbow, for the many colours it comes in.",
    tags: ["Sun", "Spring", "Rhizome"],
  },
  {
    id: "lotus",
    name: "Lotus",
    kind: "Water",
    glyph: "❁",
    art: "radial-gradient(circle at 20% 20%, #ffe0b0, transparent 45%), linear-gradient(130deg, #7b3bf2, #ff4d5e 50%, #ffae5c)",
    tone: "#ffc6a8",
    about: "Rises clean out of the mud and opens with the morning.",
    tags: ["Water", "Sun", "Seed pods"],
  },
];

type Plant = (typeof plants)[number];

/** One example of a face: the layout is all yours. */
function PlantFace({ plant, i }: { plant: Plant; i: number }) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-[1em]">
        <h3 className="text-[1.55em] font-medium leading-[1.15] tracking-[-0.02em]">{plant.name}</h3>
        <span className="font-mono text-[1em] opacity-55">{String(i + 1).padStart(2, "0")}</span>
      </div>
      <HoloScreen background={plant.art} className="mt-[1em]">
        <span className="text-[6.6em] leading-none">{plant.glyph}</span>
      </HoloScreen>
      <p className="mt-[1em] font-mono text-[0.85em] uppercase tracking-[0.16em]" style={{ color: plant.tone }}>
        {plant.kind} · {plant.tags.length} traits
      </p>
      <p className="mt-[0.45em] text-[1.05em] leading-[1.4] text-white/60">{plant.about}</p>
      <p className="mt-[0.9em] flex-1 border-t border-white/10 pt-[0.9em] text-[1.1em] leading-[1.55] text-white/90">
        {plant.tags.join(" · ")}
      </p>
      <div className="mt-[0.8em] flex justify-between font-mono text-[0.78em] uppercase tracking-[0.12em] opacity-45">
        <span>A small herbarium</span>
        <span>
          ◆ {String(i + 1).padStart(2, "0")}/{String(plants.length).padStart(2, "0")}
        </span>
      </div>
    </>
  );
}

export default function HoloCardPage() {
  return (
    <main className="mx-auto w-full max-w-[52rem] flex-1 px-6 pb-32 pt-16">
      <p className="text-sm uppercase tracking-widest text-muted">Component</p>
      <h1 className="mt-3 text-4xl font-medium tracking-tight">Holo card</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        Holographic trading cards with your content on them. They tilt toward the pointer and the foil follows it. Use
        one on its own, or deal a hand of them and hold one up to look at.
      </p>

      <p className="mt-10 text-sm text-muted">
        <span className="lg:hidden">Swipe through, tap one to hold it up.</span>
        <span className="hidden lg:inline">Hover a card, click to hold it up.</span>
      </p>
      <HoloHand className="mt-2">
        {plants.map((plant, i) => (
          <HoloCard key={plant.id} label={plant.name}>
            <PlantFace plant={plant} i={i} />
          </HoloCard>
        ))}
      </HoloHand>

      <h2 className={h2}>How it works</h2>
      <p className={p}>
        There are three pieces, and none of them has any content of its own. You bring the data; they bring the
        effect.
      </p>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-foreground/85">
        <li>
          <C>HoloCard</C> is the card: the tilt, the rainbow foil and glare that follow the pointer, a thin foil edge
          and a sheen that drifts on its own. Whatever you put inside it is its face.
        </li>
        <li>
          <C>HoloScreen</C> is an optional panel for the face: a drifting gradient seen through a grid of small
          squares. Put an icon or a glyph on it and that&apos;s made of squares too.
        </li>
        <li>
          <C>HoloHand</C> deals any cards you give it into a fanned hand on wide screens, or a row to swipe through on
          narrow ones. Hover a card to lift it clear of the others; click it to hold it up in the middle of the
          screen.
        </li>
      </ul>

      <h2 className={h2}>Install</h2>
      <Code>npm i anwyn</Code>
      <p className={p}>
        Anwyn needs React 19 or later, with React DOM. Import the styles once, anywhere: in your root layout, or next
        to the component.
      </p>

      <h2 className={h2}>Usage</h2>
      <h3 className={h3}>One card</h3>
      <Code>{`
import { HoloCard, HoloScreen } from "anwyn/holo-card";
import "anwyn/holo-card.css";

export function ProfileCard() {
  return (
    <HoloCard style={{ fontSize: 12 }}>
      <h3>Ada Lovelace</h3>
      <HoloScreen>✦</HoloScreen>
      <p>The first programmer.</p>
    </HoloCard>
  );
}
`}</Code>

      <h3 className={h3}>A hand of cards, from your data</h3>
      <p className={p}>Map your data to cards, as you would to anything else. Give each a <C>key</C> and a <C>label</C>.</p>
      <Code>{`
import { HoloCard, HoloHand, HoloScreen } from "anwyn/holo-card";
import "anwyn/holo-card.css";

export function Plants({ plants }) {
  return (
    <HoloHand>
      {plants.map((plant) => (
        <HoloCard key={plant.id} label={plant.name}>
          <h3>{plant.name}</h3>
          <HoloScreen background={plant.art}>{plant.glyph}</HoloScreen>
          <p>{plant.about}</p>
        </HoloCard>
      ))}
    </HoloHand>
  );
}
`}</Code>
      <p className={p}>
        The cards in the hand above are exactly that: five rows of sample data and one small component for their
        face, laid out with Tailwind. The fan keeps its width and curve however many cards you give it.
      </p>

      <h3 className={h3}>Sizing</h3>
      <p className={p}>
        Everything on a card is sized in <C>em</C>: a card is 25em × 35em. So one <C>font-size</C> sets the whole
        card and everything on it. Size your own content in <C>em</C> too and it scales with the card. In a hand, the
        hand sets the size; scale it with <C>--anwyn-hh-scale</C>.
      </p>

      <h3 className={h3}>In Next.js</h3>
      <p className={p}>
        The components are marked <C>&quot;use client&quot;</C>, so you can render them straight from a server
        component, and the content you pass in can be server-rendered too.
      </p>

      <h2 className={h2}>Props</h2>
      <h3 className={h3}>HoloCard</h3>
      <Table
        head={["Prop", "Default", "What it does"]}
        rows={[
          [<C key="t">children</C>, "", "The card's face. Laid out as a column, so one part can take the space left with flex: 1."],
          [<C key="t">label</C>, "", "The card's name. In a hand, screen readers announce it when the card is held up."],
          [<C key="t">palette</C>, "orange to cream", "The foil's colours, any CSS colours, at least two."],
          [
            <C key="t">tilt</C>,
            <C key="d">11</C>,
            <>
              How far it tilts toward the pointer, in degrees. <C>false</C> keeps it flat; the foil still follows.
            </>,
          ],
          ["…", "", "Any other div props: className, style, onClick and so on."],
        ]}
      />
      <h3 className={h3}>HoloScreen</h3>
      <Table
        head={["Prop", "Default", "What it does"]}
        rows={[
          [<C key="t">children</C>, "", "What's on the screen, centred. It shifts a little against the pointer."],
          [<C key="t">background</C>, "violet to pink", "What shows through the squares: any CSS background."],
          ["…", "", "Any other div props."],
        ]}
      />
      <h3 className={h3}>HoloHand</h3>
      <Table
        head={["Prop", "Default", "What it does"]}
        rows={[
          [<C key="t">children</C>, "", "The cards, usually HoloCards."],
          [
            <C key="t">hint</C>,
            "Click anywhere or press Esc…",
            <>
              Shown under a card while it&apos;s held up, or <C>false</C> for nothing.
            </>,
          ],
          [<C key="t">label</C>, <C key="d">&quot;Cards&quot;</C>, "The accessible name of the hand."],
          [<C key="t">className</C>, "", "Added to the hand."],
          [<C key="t">style</C>, "", "Merged into the hand's style."],
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        Set any of these variables on a card (with <C>style</C> or a class), or on <C>.anwyn-hc</C> to change every
        card. A held card is drawn at the end of the page, outside the hand, so style cards on the cards themselves
        rather than on the hand.
      </p>
      <Table
        head={["Variable", "Default", "What it sets"]}
        rows={[
          [<C key="v">--anwyn-hc-bg</C>, "deep violet", "The card's background: any CSS background."],
          [<C key="v">--anwyn-hc-text</C>, <C key="d">#f4eeff</C>, "The colour of its text."],
          [<C key="v">--anwyn-hc-radius</C>, <C key="d">1.3em</C>, "Its corners."],
          [<C key="v">--anwyn-hc-padding</C>, <C key="d">1.4em 1.3em 1.2em</C>, "The space around its face."],
          [<C key="v">--anwyn-hc-width</C>, <C key="d">25em</C>, "Its width. The height follows at 5 : 7."],
          [<C key="v">--anwyn-hc-foil-strength</C>, <C key="d">0.42</C>, "How strongly the rainbow foil shows."],
          [<C key="v">--anwyn-hc-edge</C>, "warm orange", "The colour the foil edge catches."],
          [<C key="v">--anwyn-hc-grid</C>, <C key="d">#0e0b1f</C>, "The lines between a screen's squares. Match it to your card's background."],
          [<C key="v">--anwyn-hh-scale</C>, <C key="d">1</C>, "The size of a hand's cards."],
          [<C key="v">--anwyn-hh-ring</C>, "orange", "The focus ring around a card in a hand."],
          [<C key="v">--anwyn-hh-bg</C>, <C key="d">Canvas</C>, "The gap inside the focus ring: your page's background."],
          [<C key="v">--anwyn-hh-backdrop</C>, "dim violet", "Behind a held card."],
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Each card in a hand is a button you can tab to; Enter or Space holds it up. A held card is a modal dialog named
        after the card&apos;s <C>label</C>, and Esc puts it back and returns focus to it. The foil, the glare and the
        sheen are decoration, hidden from screen readers; your content on the face is read as usual.
      </p>

      <h3 className={h3}>Reduced motion</h3>
      <p className={p}>
        With reduced motion on, cards still tilt with the pointer but without easing, the sheen and screens stay
        still, and a held card appears in the middle at once instead of flying there.
      </p>
    </main>
  );
}
