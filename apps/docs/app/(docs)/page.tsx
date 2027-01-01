import { Newsreader } from "next/font/google";
import Link from "next/link";
import { Code } from "@/components/doc";
import { FactsForSearch } from "@/components/facts-for-search";
import { Brand } from "@/components/home/brand";
import { Everything } from "@/components/home/everything";
import { Flow } from "@/components/home/flow";
import { Hero } from "@/components/home/hero";
import { Site } from "@/components/home/site";
import { Wall } from "@/components/home/wall";
import { facts, kB } from "@/content/facts";
import { pieces } from "@/content/pieces";
import { SITE } from "@/content/seo";

const wide = "mx-auto w-full max-w-[88rem] px-6";
const gap = "mt-24 sm:mt-36";
const h2 = "max-w-3xl text-4xl leading-[1.06] font-medium tracking-[-0.04em] text-balance sm:text-[3.25rem]";
const lead = "mt-4 max-w-xl text-lg leading-8 text-pretty text-muted";
const link = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";

// Only for the look with a serif, so it waits until that is chosen.
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", preload: false });

const api = `// components/account/api.ts
export const api: AccountApi = {
  async sendCode({ email }) {
    await auth.emailCode(email);
    return { ok: true, data: { again: 30 } };
  },
  async changePlan({ plan, every }) {
    const { url } = await payments.checkout(plan, every);
    return { ok: true, data: { to: url } };
  },
  // …the rest are the same shape
};`;

const ways = [
  { name: "One component", about: "Install the package, and import only what you need.", href: "/start" },
  {
    name: "A whole site",
    about: "Arrange the sections, and copy them in with one command.",
    href: "/composer",
  },
  {
    name: "A whole product",
    about: "The site, sign-up, billing and the app, already joined together.",
    href: "/starter",
  },
];

/** What's different, to try: break the components, put a site together, and go through a product. Then the rest. */
export default function Home() {
  return (
    <main className={`w-full flex-1 pb-24 sm:pb-32 ${newsreader.variable}`}>
      <FactsForSearch facts={{ "@type": "WebSite", name: "Anwyn", url: `${SITE}/` }} />
      <FactsForSearch
        facts={{
          "@type": "SoftwareSourceCode",
          name: "Anwyn",
          description: "React components for real products, with loading, errors and empty states already designed.",
          url: `${SITE}/`,
          codeRepository: "https://github.com/surajpathakcs/anwyn",
          license: "https://github.com/surajpathakcs/anwyn/blob/main/LICENSE",
          programmingLanguage: "TypeScript",
          runtimePlatform: "React 19",
          isAccessibleForFree: true,
          author: {
            "@type": "Person",
            "@id": "https://www.surajpathak.com/#person",
            name: "Suraj Pathak",
            url: "https://www.surajpathak.com",
          },
        }}
      />
      <Hero />

      <section aria-labelledby="home-wall" className="mx-auto mt-24 w-full max-w-[88rem] px-3 sm:mt-32 sm:px-6">
        <h2 id="home-wall" className={`${h2} mb-10 px-3 sm:px-0`}>
          Stop the server, and see what they do
        </h2>
        <Wall />
      </section>

      <section aria-labelledby="home-site" className={`${gap} bg-code py-20 sm:py-28`}>
        <div className={wide}>
          <h2 id="home-site" className={h2}>
            Put a site together, right here
          </h2>
          <p className={`${lead} mb-10`}>
            Drag its parts into order, take some out, add others. These are the real sections, and the code you get is
            the site you see.
          </p>
          <Site />
        </div>
      </section>

      <section aria-labelledby="home-flow" className={`${wide} ${gap}`}>
        <Flow>
          <h2 id="home-flow" className={h2}>
            Then the product behind it
          </h2>
          <p className={lead}>
            The SaaS starter joins a site, sign-up, team, billing and your app, with one install command. This is part
            of it, running.
          </p>
          <p className="mt-5">
            <Link href="/starter" className={link}>
              See the SaaS starter
            </Link>
          </p>
        </Flow>
      </section>

      <div className={`${wide} ${gap} grid gap-x-10 gap-y-20 lg:grid-cols-2`}>
        <section aria-labelledby="home-backend" className="flex min-w-0 flex-col">
          <h2 id="home-backend" className={h2}>
            Your backend, in one file
          </h2>
          <p className={`${lead} mb-8`}>
            Say what each call does, with any login, payments and database. Or{" "}
            <Link href="/account" className={`text-foreground ${link}`}>
              use ours
            </Link>
            , on Better Auth and Stripe.
          </p>
          <div className="min-w-0 flex-1 rounded-[1.75rem] bg-code px-2 py-1 sm:px-4">
            <Code>{api}</Code>
          </div>
        </section>
        <section aria-labelledby="home-brand" className="flex min-w-0 flex-col">
          <h2 id="home-brand" className={h2}>
            Your brand, in three lines
          </h2>
          <p className={`${lead} mb-8`}>
            Move the colour or the corners, and every component on this page follows, the running screens too.
          </p>
          <div className="flex-1">
            <Brand />
          </div>
        </section>
      </div>

      <section aria-labelledby="home-all" className={`${wide} ${gap}`}>
        <h2 id="home-all" className={h2}>
          All {pieces.length} components
        </h2>
        <Everything />
      </section>

      <section aria-labelledby="home-start" className={`${wide} ${gap}`}>
        <h2 id="home-start" className={h2}>
          Take as much as you need
        </h2>
        <ul className="mt-10 border-t border-rule">
          {ways.map(({ name, about, href }) => (
            <li key={href} className="border-b border-rule">
              <Link
                href={href}
                className="group grid items-baseline gap-x-10 gap-y-1 py-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
              >
                <span className="text-3xl font-medium tracking-[-0.035em] sm:text-5xl">{name}</span>
                <span className="text-lg leading-8 text-pretty text-muted">{about}</span>
                <span
                  aria-hidden="true"
                  className="text-2xl transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none max-lg:hidden"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-3xl leading-7 text-pretty text-muted">
          It needs React 19 and brings no other package. Half the components are {kB(facts.middle)} or less, and{" "}
          {facts.allTests.toLocaleString("en-GB")} tests are written for them.{" "}
          <Link href="/quality" className={`text-foreground ${link}`}>
            How it’s checked, and what hasn’t been tried yet
          </Link>
        </p>
      </section>
    </main>
  );
}
