import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { C, Code, DocPage, h2, p } from "@/components/doc";

export const metadata: Metadata = {
  title: "SaaS starter",
  description:
    "A site, sign-up, first steps, an app, team, plans and billing for Next.js, joined up. One command puts it in your project.",
};

const link = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";
const list = "mt-4 list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted";

export default function StarterPage() {
  return (
    <DocPage>
      <h1 className="text-4xl font-medium tracking-tight">SaaS starter</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        A whole product, from the front page to the first invoice sent. It&apos;s called Farland until you give it your
        own name.
      </p>
      <Link href="/templates/starter" className="group mt-10 block">
        <Image
          src="/templates/starter.jpg"
          alt="The overview: what is owed, who is late with a button to remind them, and what was paid by month"
          width={1440}
          height={1080}
          sizes="(min-width: 1024px) 52rem, 100vw"
          priority
          className="rounded-xl border border-edge transition-colors group-hover:border-foreground/25"
        />
        <span className={`mt-4 inline-block ${link}`}>Start at the front page</span>
      </Link>

      <h2 className={h2}>What&apos;s in it</h2>
      <ul className={list}>
        <li>
          <strong className="font-medium">The site:</strong> a home page, pricing and a privacy page to fill in, with
          the question about cookies and a help window.
        </li>
        <li>
          <strong className="font-medium">The way in:</strong> sign-up, first steps, team, plans and billing. It&apos;s
          all of{" "}
          <Link href="/account" className={link}>
            Sign-up to paid
          </Link>
          .
        </li>
        <li>
          <strong className="font-medium">The app:</strong> an overview, invoices you can write, send and chase, API
          keys and settings. <C>Ctrl K</C> finds all of it.
        </li>
        <li>
          <strong className="font-medium">The first day:</strong> an empty account has a short list to begin with. A
          step ticks when it has really been done.
        </li>
      </ul>

      <h2 className={h2}>Put it in your project</h2>
      <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/app-starter.json`}</Code>
      <p className={p}>
        It needs Next.js with Tailwind and shadcn, and is best in a new project. It asks before it replaces{" "}
        <C>app/page.tsx</C>: say yes, since that becomes your front page. Your <C>app/layout.tsx</C> stays as it is. The
        pages are yours to change, and the components in them come from <C>anwyn</C> on npm, which the command installs.
      </p>

      <h2 className={h2}>The first run</h2>
      <p className={p}>
        Open <C>/</C> and sign up with any address. No email is sent: the code is shown on the page. Then follow the
        list, or fill the account with examples to look around. “Try what goes wrong” drops the connection or ends the
        session, and what you were writing is still there.
      </p>

      <h2 className={h2}>Where things are</h2>
      <ul className={list}>
        <li>
          <C>/</C>, <C>/pricing</C> and <C>/privacy</C> are the site, <C>/account</C> the way in, and <C>/app</C>{" "}
          everything behind it.
        </li>
        <li>
          <C>components/starter</C> has the parts of the site and the app, and <C>components/account</C> those of the
          way in.
        </li>
        <li>
          <C>components/sections</C> has the parts of a page, such as the footer. The components they&apos;re all made
          of stay in the package.
        </li>
      </ul>

      <h2 className={h2}>Make it yours</h2>
      <ul className={list}>
        <li>
          <strong className="font-medium">Name and photograph:</strong> <C>product</C> in{" "}
          <C>components/account/base.ts</C>. The photograph comes from our site, so put in your own.
        </li>
        <li>
          <strong className="font-medium">Ways to sign in:</strong> <C>ways</C>, in the same file, switches passwords,
          Google and passkeys off. A code by email is always there.
        </li>
        <li>
          <strong className="font-medium">Colours:</strong> your shadcn theme, in <C>app/globals.css</C>.
        </li>
        <li>
          <strong className="font-medium">Plans:</strong> <C>components/account/plans.ts</C>. The pricing page and
          Billing both read it.
        </li>
        <li>
          <strong className="font-medium">Words:</strong> <C>components/starter/content.ts</C>. The tour and its
          pictures are in <C>pictures.tsx</C> beside it, and the opening in <C>components/sections/hero-product.tsx</C>.
        </li>
        <li>
          <strong className="font-medium">Pages:</strong> put <C>Inside</C> around a new one, as the others do, and give
          it an entry in <C>components/starter/nav.tsx</C>. Then it&apos;s in the menu and in the search.
        </li>
      </ul>

      <h2 className={h2}>Connect it</h2>
      <p className={p}>
        Until you do, everything is pretend and kept in the browser. It protects nothing, so don&apos;t put it in front
        of customers. This brings real sign-in, companies and payments, on Better Auth and Stripe:
      </p>
      <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/connect-starter.json`}</Code>
      <p className={p}>
        Say yes to replacing <C>who.ts</C>. <C>connectors/account/README.md</C> has the steps and the keys it needs, and
        the invoices stay pretend, one set for each person who signs in. With another backend, fill in{" "}
        <C>components/account/api.ts</C> and <C>components/starter/who.ts</C> yourself.
      </p>
      <p className={p}>
        The invoices, keys and feedback go through <C>components/starter/data.ts</C>. Give each function a call to your
        server and keep what it answers, then delete <C>pretend.ts</C> and <C>who.ts</C>:
      </p>
      <Code>{`export async function getInvoices(query: DataTableQuery, signal?: AbortSignal) {
  const answer = await fetch("/api/invoices", { method: "POST", body: JSON.stringify(query), signal });
  return answer.json(); // { ok: true, data: { rows, total } }
}`}</Code>
      <p className={p}>Your server decides who may see what, each time it&apos;s asked:</p>
      <Code>{`// app/api/invoices/route.ts
import { whoAsks } from "@/connectors/account/session";

export async function POST(request: Request) {
  const who = await whoAsks();
  if (!who?.company) return Response.json({ ok: false, reason: "signed-out" });
  const query = await request.json(); // from a browser, so check it
  return Response.json({ ok: true, data: await invoicesOf(who.company.id, query) });
}`}</Code>
      <p className={p}>
        Whatever changes something also asks whether the plan allows it. The rules are in{" "}
        <C>components/starter/rules.ts</C>: Solo sends 3 invoices a month, and a company whose plan has ended, or
        wasn&apos;t paid for in time, can look but not change. A form can also send the same thing twice, when an answer
        gets lost. The invoice&apos;s id is made when the form opens, so let your database keep it once:
      </p>
      <Code>{`// app/api/invoices/save/route.ts
import { refusal, sendRefusal, wrongWith } from "@/components/starter/rules";
import { whoAsks } from "@/connectors/account/session";

export async function POST(request: Request) {
  const who = await whoAsks();
  if (!who?.company || !who.standing) return Response.json({ ok: false, reason: "signed-out" });
  const { draft, send } = await request.json(); // check its shape first
  const errors = wrongWith(draft, send);
  if (Object.keys(errors).length > 0) return Response.json({ ok: false, errors });

  // Sent already, and the answer got lost: give the same answer again.
  const sent = await sentInvoice(who.company.id, draft.id);
  if (sent) return Response.json({ ok: true, data: sent });

  const no = send
    ? sendRefusal(who.standing, await sentThisMonth(who.company.id))
    : refusal(who.standing);
  if (no) return Response.json(no);
  // A unique key on (company, id), and "on conflict do update ... where sent is null".
  return Response.json({ ok: true, data: await keepOnce(who.company.id, draft, send) });
}`}</Code>
      <p className={p}>
        Take the company, the role and the plan from <C>whoAsks</C>, never from the request. Answer <C>signed-out</C>{" "}
        and people sign in on the spot, then carry on. The connector also brings <C>proxy.ts</C>, which sends strangers
        to sign in before the app loads. It only looks for a cookie, so it&apos;s a courtesy and not the lock. A check
        in <C>layout.tsx</C> isn&apos;t one either: a layout doesn&apos;t run again when people move between its pages.
      </p>

      <h2 className={h2}>Take a part out</h2>
      <ul className={list}>
        <li>
          <strong className="font-medium">API keys:</strong> delete <C>app/app/settings/keys</C> and{" "}
          <C>components/starter/keys.tsx</C>, and the entry in <C>nav.tsx</C>.
        </li>
        <li>
          <strong className="font-medium">Help, feedback or cookies:</strong> take the line out of <C>shell.tsx</C>,{" "}
          <C>site.tsx</C> or both.
        </li>
        <li>
          <strong className="font-medium">The first steps:</strong> take <C>Start</C> out of <C>overview.tsx</C>, and
          delete <C>start.tsx</C>.
        </li>
      </ul>
      <p className={p}>TypeScript then points at anything left over.</p>

      <h2 className={h2}>What it leaves to you</h2>
      <p className={p}>
        A database for your own things, sending invoices and reminders, and what your privacy page says. Holding people
        to their plan, too: <C>rules.ts</C> knows the limits, but only your server can keep them, so ask it in every
        route that changes something. What else your plans promise, in <C>plans.ts</C>, is yours to build or take out.
      </p>
      <p className={p}>
        The help window answers from a script. For real answers, add <C>connect-help-answers</C> the same way, write
        what it should know at the top of its file, and take <C>ask</C> out where <C>Help</C> is used.
      </p>
      <p className={p}>
        The payments, Google and passkeys of the connector have not been tried with real accounts yet, so try them in
        test mode first.
      </p>
    </DocPage>
  );
}
