import type { Metadata } from "next";
import Link from "next/link";
import { C, Code, DocPage, h2, p } from "@/components/doc";

export const metadata: Metadata = {
  title: "Get started",
  description: "Install Anwyn, put the first component on a page, and make it look like yours.",
};

const link = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";

const kinds = [
  {
    name: "Component",
    what: "A single part, like a button",
    how: "Import it from anwyn",
    yours: "Its look, from outside",
  },
  { name: "Section", what: "One part of a page, like pricing", how: "Copy it with a command", yours: "All of it" },
  { name: "Template", what: "Whole pages", how: "Copy it with a command", yours: "All of it" },
];

/** What there is, how each arrives, and how much of it is the reader's to change. */
function Kinds() {
  return (
    <div className="my-6 overflow-x-auto">
      <table className="w-full min-w-120 text-left text-sm">
        <thead className="text-muted">
          <tr className="border-b border-rule">
            <th className="py-2.5 pr-4 font-normal">Kind</th>
            <th className="py-2.5 pr-4 font-normal">What it is</th>
            <th className="py-2.5 pr-4 font-normal">How you get it</th>
            <th className="py-2.5 font-normal">Yours to change</th>
          </tr>
        </thead>
        <tbody>
          {kinds.map(({ name, what, how, yours }) => (
            <tr key={name} className="border-b border-rule">
              <th scope="row" className="py-2.5 pr-4 font-medium">
                {name}
              </th>
              <td className="py-2.5 pr-4">{what}</td>
              <td className="py-2.5 pr-4">{how}</td>
              <td className="py-2.5">{yours}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function StartPage() {
  return (
    <DocPage>
      <h1 className="text-4xl font-medium tracking-tight">Get started</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        One package, one line of CSS, and one import for each component. There is no provider to wrap your app in.
      </p>

      <h2 className={h2}>Install</h2>
      <Code>npm i anwyn</Code>
      <p className={p}>It needs React 19 or later, and brings no other package with it.</p>
      <p className={p}>
        Then add the styles once, at the top of your global stylesheet. If you use Tailwind, put them straight after it.
      </p>
      <Code lang="css">{`@import "tailwindcss";
@import "anwyn/styles.css";`}</Code>

      <h2 className={h2}>Use one</h2>
      <p className={p}>Import a component wherever you need it.</p>
      <Code>{`import { Button } from "anwyn/button";

export function Save() {
  return <Button onClick={() => saveBooking()}>Save</Button>;
}`}</Code>
      <p className={p}>
        If <C>saveBooking</C> returns a promise, the button shows the wait, then a tick, or a mark if it failed.
      </p>
      <p className={p}>
        The larger and rarer ones, such as <C>Chat</C>, <C>Video</C> and <C>Globe</C>, aren&apos;t in the shared styles,
        so that sites without them don&apos;t carry them. Their pages show one more line to add.
      </p>

      <h2 className={h2}>Take a whole section</h2>
      <p className={p}>
        Components stay in the package. Sections and templates are copied into your project, and are yours to change.
      </p>
      <Kinds />
      <Code>npx shadcn@latest add https://anwyn.surajpathak.com/r/section-pricing.json</Code>
      <p className={p}>
        That gives you one file, <C>components/sections/pricing.tsx</C>. It installs <C>anwyn</C> and adds the styles if
        you haven&apos;t yet. It needs Tailwind and shadcn. You can also copy the file by hand, from the section&apos;s
        own page.
      </p>

      <h2 className={h2}>Links</h2>
      <p className={p}>
        Give a button an <C>href</C> and it&apos;s a real link. To change page without loading it all again, hand it
        your framework&apos;s own link.
      </p>
      <Code>{`import Link from "next/link";
import { Button } from "anwyn/button";

<Button href="/pricing">See pricing</Button>

<Button render={<Link href="/pricing" />}>See pricing</Button>`}</Code>

      <h2 className={h2}>Is it free?</h2>
      <p className={p}>
        Yes, in any app, website or product, paid work included. You can&apos;t publish it again as another component
        library or template collection.
      </p>

      <h2 className={h2}>Does it need Next.js or Tailwind?</h2>
      <p className={p}>
        The components need only React 19, so they work in Vite and other React projects too, with or without Tailwind.
        Sections and templates use Tailwind, and some templates are made for Next.js.
      </p>

      <h2 className={h2}>Make it yours</h2>
      <p className={p}>
        Three lines give every component your colour and your corners. Leave out any you don&apos;t need.
      </p>
      <Code lang="css">{`:root {
  --anwyn-brand: #0a7d5a;     /* what is chosen, filled or pressed */
  --anwyn-brand-ink: #ffffff; /* the words on it */
  --anwyn-radius: 10px;
}`}</Code>
      <p className={p}>
        To go further, <C>--anwyn-size</C> sets the text, <C>--anwyn-color</C> and <C>--anwyn-quiet</C> the words,{" "}
        <C>--anwyn-paper</C>, <C>--anwyn-ground</C> and <C>--anwyn-bed</C> what&apos;s behind them, <C>--anwyn-edge</C>{" "}
        the lines, and <C>--anwyn-error</C> and <C>--anwyn-success</C> the news. Set the colours again where your site
        is dark.
      </p>
      <p className={p}>
        If you have a shadcn theme, point them at it once. They follow it in the light and in the dark, as long as your{" "}
        <C>html</C> says which with a <C>light</C> or <C>dark</C> class.
      </p>
      <Code lang="css">{`:root {
  --anwyn-brand: var(--primary);
  --anwyn-brand-ink: var(--primary-foreground);
  --anwyn-radius: var(--radius);
  --anwyn-color: var(--foreground);
  --anwyn-quiet: var(--muted-foreground);
  --anwyn-paper: var(--popover);
  --anwyn-ground: var(--background);
  --anwyn-bed: var(--muted);
  --anwyn-edge: var(--border);
}`}</Code>
      <p className={p}>Tailwind classes work on the outside of every component, and so does your own CSS.</p>
      <Code>{`<Button className="rounded-full bg-red-600 px-8 text-white">Delete</Button>`}</Code>
      <p className={p}>
        To change every button on your site, make one small file of your own and use that everywhere. Updates to Anwyn
        won&apos;t touch it.
      </p>
      <Code>{`import { Button as Base, type ButtonProps } from "anwyn/button";

export const Button = (props: ButtonProps) => (
  <Base {...props} className={\`rounded-full px-8 \${props.className ?? ""}\`} />
);`}</Code>
      <p className={p}>
        The parts inside, such as the rows of a list, take their colours and sizes from CSS variables. Each
        component&apos;s page lists its own under Styling.
      </p>
      <Code lang="css">{`.my-form {
  --anwyn-combobox-radius: 4px;
}`}</Code>
      <p className={p}>
        If you don&apos;t use Tailwind, put your page&apos;s reset in a layer. Otherwise it also resets the
        components&apos; padding.
      </p>
      <Code lang="css">{`@layer base {
  * {
    margin: 0;
    padding: 0;
  }
}`}</Code>

      <h2 className={h2}>Dark mode</h2>
      <p className={p}>
        Components follow your site&apos;s own switch: a <C>dark</C> or <C>light</C> class, or <C>data-theme</C>. With
        neither, they follow the visitor&apos;s system, so if your site is only ever light, put <C>{`class="light"`}</C>{" "}
        on your <C>html</C>. To fix one, give it <C>{`theme="dark"`}</C>.
      </p>

      <h2 className={h2} id="ai">
        Using an AI agent?
      </h2>
      <p className={p}>
        Give it the Anwyn skill. It tells Claude Code, Cursor and others which component to pick, how to use it and what
        to check at the end, so they guess less. There are{" "}
        <Link href="/skills" className={link}>
          more skills
        </Link>{" "}
        for motion and for finishing what you build.
      </p>
      <Code>npx skills add surajpathakcs/anwyn --skill anwyn</Code>
      <p className={p}>
        If yours doesn&apos;t take skills, point it at{" "}
        <a href="/llms.txt" className={link}>
          llms.txt
        </a>
        , a plain list of every component. For one component, press &ldquo;Copy for AI&rdquo; at the top of its page and
        paste.
      </p>

      <h2 className={h2}>Updates</h2>
      <p className={p}>
        Nothing changes until you update. Small releases, such as 0.1.1 to 0.1.2, fix things and never break your code.
        If something has to be renamed, that waits for a larger one, such as 0.2.0, and the release notes say what to
        change. What you copied is never touched.
      </p>

      <h2 className={h2}>Where next</h2>
      <p className={p}>
        Look through{" "}
        <Link href="/components" className={link}>
          all the components
        </Link>
        , take a whole{" "}
        <Link href="/sections" className={link}>
          section of a page
        </Link>
        , or read{" "}
        <Link href="/quality" className={link}>
          how it&apos;s all checked
        </Link>
        .
      </p>
    </DocPage>
  );
}
