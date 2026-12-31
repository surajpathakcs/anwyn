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
          <strong className="font-medium">Sign in:</strong> a code by email, Google or a passkey. Nobody has to have a
          password. Those who want one can choose it, change it, and get back in when they&apos;ve forgotten it.
        </li>
        <li>
          <strong className="font-medium">First steps:</strong> their name, their company, their team and a plan.
        </li>
        <li>
          <strong className="font-medium">Team:</strong> roles, more than one owner if they like, invites that run out,
          and the page where one is accepted.
        </li>
        <li>
          <strong className="font-medium">Plans and billing:</strong> a trial, a change of plan, invoices, a missed
          payment, and stopping without a fight.
        </li>
        <li>
          <strong className="font-medium">Their account:</strong> their name, their email address, how and where
          they&apos;re signed in, their passkeys, and deleting it.
        </li>
      </ul>

      <h2 className={h2}>When things go wrong</h2>
      <p className={p}>
        Press “Try what goes wrong” in the corner of the demo. A code or a reset link runs out, a password is wrong, a
        card is declined, an invite was meant for someone else, the connection drops. If the session ends while someone
        is typing, they sign in on the spot and what they typed is still there.
      </p>

      <h2 className={h2}>Put it in your project</h2>
      <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/app-account.json`}</Code>
      <p className={p}>
        It needs Next.js with Tailwind and shadcn. The pages arrive in <C>app/account</C>, and everything they&apos;re
        made of in <C>components/account</C>. Open <C>/account</C> and it runs, with a pretend backend. It takes its
        colours from your theme. Those files are yours to change. The components they use come from <C>anwyn</C> on npm,
        which the command installs.
      </p>

      <h2 className={h2}>Choose the ways in</h2>
      <p className={p}>
        A code by email is always there. The others are one line in <C>components/account/base.ts</C>. Set one to{" "}
        <C>false</C>, and no screen mentions it:
      </p>
      <Code>{`export const ways = { password: true, google: true, passkey: true };`}</Code>
      <p className={p}>
        A password needs 15 characters or more, and that&apos;s the only rule about its shape. Spaces are fine, capitals
        and symbols are up to them, and the ones a stranger would try first are refused, with the reason beside the
        field. It&apos;s what NIST and OWASP advise where a password is enough to get in. The number is in{" "}
        <C>password.ts</C>.
      </p>
      <p className={p}>
        To change a password you need the one you have. To choose a first one, or to move to another address, you need
        to have signed in within the last 15 minutes. If it was longer ago, the page asks once more and then carries on.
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
        shown beside that field. Answer with the reason <C>signed-out</C> and they&apos;re asked to sign in again, or
        with <C>stale</C> if they signed in too long ago for what they want to change. Then delete the <C>pay</C> page
        and the files whose names begin with <C>demo</C>.
      </p>

      <p className={p}>
        A link into your product can survive signing in. Send people to the sign-in page with the path they were after,
        with <C>signInFor(path)</C> from <C>next.ts</C>, and they go there once they&apos;re in. Only pages under{" "}
        <C>inside</C> in <C>base.ts</C> count, so nobody can write a link that signs people in and sends them to another
        site.
      </p>

      <h2 className={h2}>Or take a backend that&apos;s ready</h2>
      <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/connect-account.json`}</Code>
      <p className={p}>
        This one runs on Better Auth and Stripe, in your own project and database. Codes, reset links and passwords are
        kept scrambled, every call checks who is asking, and prices come from your Stripe account.{" "}
        <C>connectors/account/README.md</C> lists the keys it needs.
      </p>
      <p className={p}>
        An account is only made once its address is proved, so nobody can wait in one made in someone else&apos;s name.
        The sign-in and reset pages say the same whether or not an address has an account. Codes, wrong codes and wrong
        passwords are counted for each address, ten an hour, wherever they come from. A browser that has signed in
        before has a count of its own, so a stranger who uses up the tries can&apos;t lock the person out of it.
      </p>
      <p className={p}>
        A reset signs out every other device, tells the person by email, and shows them their passkeys, in case one
        isn&apos;t theirs. A bigger plan is paid for at once, or it stays as it was. The bill is for owners only. When a
        plan isn&apos;t paid for, whoever is there stays and nobody new gets in.
      </p>
      <p className={p}>
        The sign-in, team and account calls have been tested against a real database. Payments have only met a stand-in
        that answers the way Stripe&apos;s guides say, and Google and passkeys have not been tried with real accounts,
        so try all three in test mode first.
      </p>

      <h2 className={h2}>What it leaves to you</h2>
      <p className={p}>
        Being safe is your server&apos;s job: it has to check who is asking on every call, and never take a price or a
        role from the browser. Card details never come near these pages. They belong on your payment service&apos;s own.
      </p>
    </DocPage>
  );
}
