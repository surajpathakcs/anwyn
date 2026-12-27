import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { C, Code, DocPage, h2, p } from "@/components/doc";

export const metadata: Metadata = {
  title: "Sign-up to paid",
  description:
    "Sign in, first steps, team, plans and billing for Next.js, with what goes wrong handled. Bring your own backend.",
};

const link = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";
const list = "mt-4 list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted";

export default function AccountPage() {
  return (
    <DocPage>
      <h1 className="text-4xl font-medium tracking-tight">Sign-up to paid</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        Everything between “Sign up” and “Paid”: the pages every product needs and nobody enjoys building. They work
        with the backend you have.
      </p>
      <Link href="/templates/account" className="group mt-10 block">
        <Image
          src="/templates/account.jpg"
          alt="The first steps: a form on one side, and a card on a photograph that fills in as you type"
          width={1440}
          height={1080}
          sizes="(min-width: 1024px) 52rem, 100vw"
          priority
          className="rounded-xl border border-edge transition-colors group-hover:border-foreground/25"
        />
        <span className={`mt-4 inline-block ${link}`}>Try it from the start</span>
      </Link>

      <h2 className={h2}>What&apos;s in it</h2>
      <ul className={list}>
        <li>
          <strong className="font-medium">Sign in:</strong> a code by email, Google or a passkey. There are no passwords
          to forget or to leak.
        </li>
        <li>
          <strong className="font-medium">First steps:</strong> their name, their company, their team and a plan.
        </li>
        <li>
          <strong className="font-medium">Team:</strong> roles, invites that run out, and the page where one is
          accepted.
        </li>
        <li>
          <strong className="font-medium">Plans and billing:</strong> a trial, a change of plan, invoices, a missed
          payment, and stopping without a fight.
        </li>
        <li>
          <strong className="font-medium">Their account:</strong> their name, where they&apos;re signed in, and deleting
          it.
        </li>
      </ul>

      <h2 className={h2}>When things go wrong</h2>
      <p className={p}>
        Press “Try what goes wrong” in the corner of the demo. A code runs out, a card is declined, an invite was meant
        for someone else, the connection drops. If the session ends while someone is typing, they sign in on the spot
        and what they typed is still there.
      </p>

      <h2 className={h2}>Put it in your project</h2>
      <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/app-account.json`}</Code>
      <p className={p}>
        It needs Next.js with Tailwind and shadcn. The pages arrive in <C>app/account</C>, and everything they&apos;re
        made of in <C>components/account</C>. Open <C>/account</C> and it runs, with a pretend backend. It takes its
        colours from your theme.
      </p>

      <h2 className={h2}>Connect it</h2>
      <p className={p}>
        The pages only know one object, in <C>components/account/api.ts</C>. Put yours there, with the functions
        described in <C>types.ts</C>:
      </p>
      <Code>{`export const api: AccountApi = {
  async sendCode({ email }) {
    const answer = await fetch("/api/send-code", { method: "POST", body: JSON.stringify({ email }) });
    return answer.json(); // { ok: true, data: { again: 30 } }
  },
  // …
};`}</Code>
      <p className={p}>
        For something a person can put right, answer with <C>{`{ ok: false, errors: { code: "…" } }`}</C>, and it&apos;s
        shown beside that field. Answer with the reason <C>signed-out</C> and they&apos;re asked to sign in again. Then
        delete <C>demo.ts</C>, <C>demo-panel.tsx</C> and the <C>pay</C> page.
      </p>

      <h2 className={h2}>Or take a backend that&apos;s ready</h2>
      <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/connect-account.json`}</Code>
      <p className={p}>
        This one runs on Better Auth and Stripe, in your own project and database. Codes are kept scrambled, every call
        checks who is asking, and prices come from your Stripe account. <C>connectors/account/README.md</C> lists the
        keys it needs.
      </p>
      <p className={p}>
        It has been tested against a real database: codes, companies, invites, roles, devices and deletion. Payments,
        Google and passkeys have not been tried with real accounts yet, so try them in test mode first.
      </p>

      <h2 className={h2}>What it leaves to you</h2>
      <p className={p}>
        Being safe is your server&apos;s job: it has to check who is asking on every call, and never take a price or a
        role from the browser. Card details never come near these pages. They belong on your payment service&apos;s own.
      </p>
    </DocPage>
  );
}
