import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { C, Code, DocPage, h2, p } from "@/components/doc";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "A working dashboard for Next.js: overview, customers, team and plan, in your project with one command.",
};

const link = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";
const list = "mt-4 list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted";

export default function DashboardPage() {
  return (
    <DocPage>
      <h1 className="text-4xl font-medium tracking-tight">Dashboard</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        The part of your product people see after they sign in. It has three pages that work, and one file that connects
        them to your API.
      </p>
      <Link href="/templates/admin" className="group mt-10 block">
        <Image
          src="/templates/admin.jpg"
          alt="The overview: revenue, customers, a chart by month and payments that failed"
          width={1440}
          height={1080}
          sizes="(min-width: 1024px) 52rem, 100vw"
          priority
          className="rounded-xl border border-edge transition-colors group-hover:border-foreground/25"
        />
        <span className={`mt-4 inline-block ${link}`}>Open it and try everything</span>
      </Link>

      <h2 className={h2}>Put it in your project</h2>
      <Code>{`npx shadcn@latest add https://anwyn.surajpathak.com/r/app-dashboard.json`}</Code>
      <p className={p}>
        It needs Next.js with Tailwind and shadcn. The pages arrive in <C>app/dashboard</C>, and everything they&apos;re
        made of in <C>components/dashboard</C>. Open <C>/dashboard</C> and it runs, with invented customers. It takes
        its colours from your theme. Those files are yours to change. The components they use come from <C>anwyn</C> on
        npm, which the command installs.
      </p>

      <h2 className={h2}>What&apos;s in it</h2>
      <ul className={list}>
        <li>
          <strong className="font-medium">Overview:</strong> four numbers, revenue against the plan, where it comes
          from, and the payments that failed.
        </li>
        <li>
          <strong className="font-medium">Customers:</strong> a table that searches, filters and orders on the server.
          Press a customer to change their plan, or add a new one.
        </li>
        <li>
          <strong className="font-medium">Settings:</strong> the workspace, the team and its invitations, the plan, and
          which letters to send.
        </li>
        <li>
          <strong className="font-medium">Around them:</strong> a menu that folds, a drawer on a phone, and a search box
          on <C>Ctrl K</C>.
        </li>
      </ul>

      <h2 className={h2}>Connect it</h2>
      <p className={p}>
        Everything it fetches or saves is a function in <C>components/dashboard/data.ts</C>. Keep the names, and fill
        each one with a call to your own API:
      </p>
      <Code>{`export async function getCustomers(query: DataTableQuery, signal?: AbortSignal) {
  const answer = await fetch("/api/customers", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(query),
    signal,
  });
  if (!answer.ok) throw new Error("Customers didn't load");
  return answer.json(); // { rows, total }
}`}</Code>
      <p className={p}>
        A function that throws gets its page another try. One that returns <C>{`{ email: "Already in use" }`}</C> has it
        shown beside that field. Your server still has to check who is asking and what for: the pages can&apos;t.
      </p>

      <h2 className={h2}>When the server is down</h2>
      <p className={p}>
        Open the search box and choose “Pretend the server is down”. Pages that can&apos;t load offer another try, a
        change that can&apos;t be saved goes back to what it was, and forms keep what you typed. Take it out once your
        API is in: it lives at the end of <C>data.ts</C>, and in one entry of <C>shell.tsx</C>.
      </p>

      <h2 className={h2}>What it leaves to you</h2>
      <p className={p}>
        Signing in, and who may see what. Put your own check in <C>app/dashboard/layout.tsx</C> or in front of it, and
        on every function your server offers.
      </p>
    </DocPage>
  );
}
