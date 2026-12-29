import type { Metadata } from "next";
import Link from "next/link";
import { C, Code, DocPage, h2, p } from "@/components/doc";

export const metadata: Metadata = {
  title: "Get started",
  description: "Install Anwyn, put the first component on a page, and make it look like yours.",
};

const link = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";

export default function StartPage() {
  return (
    <DocPage>
      <h1 className="text-4xl font-medium tracking-tight">Get started</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        One package, one import for each component. There is no provider to wrap your app in and nothing to set up.
      </p>

      <h2 className={h2}>Install</h2>
      <Code>npm i anwyn</Code>
      <p className={p}>It needs React 19 or later, and brings no other package with it.</p>

      <h2 className={h2}>Use one</h2>
      <p className={p}>Import a component and its stylesheet. Only what you import reaches your visitors.</p>
      <Code>{`import { Button } from "anwyn/button";
import "anwyn/button.css";

export function Save() {
  return <Button onClick={() => saveBooking()}>Save</Button>;
}`}</Code>
      <p className={p}>
        If <C>saveBooking</C> returns a promise, the button shows the wait, then a tick, or a mark if it failed. Using
        many? Import every stylesheet at once with <C>{`import "anwyn/styles.css"`}</C>.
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
        on your <C>html</C>. Copied with shadcn, they follow only the <C>dark</C> class, as the rest of your project
        does. To fix one, give it <C>{`theme="dark"`}</C>.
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

      <h2 className={h2}>Own the code instead</h2>
      <p className={p}>
        You can copy a component&apos;s source into your project and change anything. It won&apos;t get our fixes after
        that, so prefer the package unless you need to change how it works.
      </p>
      <Code>npx shadcn@latest add https://anwyn.surajpathak.com/r/button.json</Code>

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
