import type { Metadata } from "next";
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
import { PageTransitionDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "page-transition") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Page transition">
        Seven ways to move between pages. Below is a real little site: choose a transition to play it, or use the
        site&apos;s own links.
      </DocHeader>

      <PageTransitionDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Put it round your site once. It listens for clicks on links to your other pages, lets your router change the
        page, and animates between the two. Your links stay as they are.
      </p>
      <p className={p}>
        Links to other sites, new tabs, downloads and parts of the same page are left alone. So are the browser&apos;s
        back and forward buttons, which people expect to be instant.
      </p>

      <Blueprint slug="page-transition">
        Rise, halfway. The browser takes a picture of each page, so nothing in either has to know about the other.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="page-transition" />

      <h2 className={h2}>Usage</h2>
      <p className={p}>With Next.js, make one client component:</p>
      <Code>{`"use client";

import { usePathname, useRouter } from "next/navigation";
import { PageTransition } from "anwyn/page-transition";
import "anwyn/page-transition.css";

export function Transitions({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <PageTransition kind="rise" path={usePathname()} navigate={(href) => router.push(href)}>
      {children}
    </PageTransition>
  );
}`}</Code>
      <p className={p}>
        Then put it round <C>{"{children}"}</C> in your root layout. Any other router works the same way: it needs the
        current path, and a function that goes to a new one.
      </p>

      <h3 className={h3}>The seven kinds</h3>
      <dl className="mt-5 grid gap-x-8 gap-y-3 leading-7 sm:grid-cols-[7rem_1fr]">
        {[
          ["rise", "The next page slides up from underneath while the old one sinks back and dims."],
          ["bend", "It slides up while its pictures bend like paper and settle flat. Headings follow."],
          ["open", "The next page opens out of the link you pressed until it fills the screen."],
          ["diagonal", "The next page is drawn across from a corner, sharpening as it comes."],
          ["sweep", "The old page fades, and the new one is wiped in with a soft edge."],
          ["cover", "A curved sheet rises with your logo on it, then lifts away."],
          ["scribble", "One thick stroke scribbles the page out, then unwinds."],
        ].map(([kind, what]) => (
          <div key={kind} className="contents">
            <dt>
              <C>{kind}</C>
            </dt>
            <dd className="text-foreground/85">{what}</dd>
          </div>
        ))}
      </dl>

      <h3 className={h3}>Your logo on the cover</h3>
      <Code>{`<PageTransition kind="cover" logo={<Logo />} path={path} navigate={navigate}>`}</Code>

      <h3 className={h3}>A different one for some links</h3>
      <Code>{`<Link href="/work/skye" data-anwyn-page="open">Skye</Link>
<Link href="/legal" data-anwyn-page="none">Terms</Link>`}</Code>

      <h3 className={h3}>Choosing what bends</h3>
      <p className={p}>
        Bend finds the pictures on the new page by itself. Mark anything else that should bend, such as a card, or leave
        a picture out.
      </p>
      <Code>{`<div data-anwyn-bend>…</div>
<img data-anwyn-bend="none" src="/map.png" alt="Map" />`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "path", type: "string", children: "The page you're on, from your router: its pathname." },
          { name: "navigate", type: "(href: string) => void", children: "Goes to a page, such as your router's push." },
          {
            name: "kind",
            type: '"rise" | "bend" | "open" | "diagonal" | "sweep" | "cover" | "scribble"',
            default: '"rise"',
            children: "How pages arrive.",
          },
          { name: "logo", type: "ReactNode", optional: true, children: "What the cover carries." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-page-colour", light: "#22332a", dark: "#22332a", children: "The cover and the scribble." },
          { name: "--anwyn-page-ink", light: "#f4f0e4", dark: "#f4f0e4", children: "The logo on the cover." },
          {
            name: "--anwyn-page-time",
            light: "950ms",
            dark: "950ms",
            children: "How long it takes. Covers do this twice.",
          },
          { name: "--anwyn-page-ease", light: "cubic-bezier(…)", dark: "cubic-bezier(…)", children: "Its easing." },
        ]}
      />
      <p className={p}>
        Set these on <C>:root</C>, because the pictures of the pages belong to the whole document.
      </p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Links stay real links, so the keyboard, screen readers and opening in a new tab all work as before. Your router
        still announces the new page. The cover is hidden from screen readers.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Pages simply change.</p>

      <h2 className={h2}>Notes</h2>
      <ul className="mt-4 list-disc space-y-2 pl-6 leading-7 text-foreground/85">
        <li>
          Rise, Bend, Open, Diagonal and Sweep use the browser&apos;s View Transitions. Where they&apos;re missing,
          pages simply change. Cover and Scribble work everywhere.
        </li>
        <li>
          The old page stands still while the next one loads. If that takes longer than 1.5 seconds the animation is
          skipped. For slow pages, Cover and Scribble hide the wait.
        </li>
      </ul>
      <PhotoCredits files={["p1018.jpg", "p1015.jpg", "p29.jpg", "p1043.jpg"]} />
    </DocPage>
  );
}
