import type { Metadata } from "next";
import Link from "next/link";
import { C, Code, DocPage, h2, p } from "@/components/doc";
import { sections } from "@/content/sections";

export const metadata: Metadata = {
  title: "Connect it",
  description: "How a section reaches your backend, whatever that is.",
};

const link = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";

export default function ConnectPage() {
  const connected = sections.filter(({ connect }) => connect);
  return (
    <DocPage>
      <h1 className="text-4xl font-medium tracking-tight">Connect it</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        Data goes in, and one function comes out. What&apos;s behind that function is yours, so it can be a database, an
        API or a company&apos;s gateway.
      </p>

      <h2 className={h2}>The rule</h2>
      <Code>{`<StayBooking rooms={await getRooms()} onRequest={requestStay} />`}</Code>
      <p className={p}>
        The section shows the wait, the mistakes, the failure and the thanks. Your function only has to say how it went:
      </p>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted">
        <li>
          <strong className="font-medium">It worked:</strong> return nothing.
        </li>
        <li>
          <strong className="font-medium">A field is wrong:</strong> return{" "}
          <C>{`{ errors: { email: "We don't know this address" } }`}</C>. Each is shown beside its field.
        </li>
        <li>
          <strong className="font-medium">Something else is wrong:</strong> return{" "}
          <C>{`{ message: "Those nights have just gone." }`}</C>
        </li>
        <li>
          <strong className="font-medium">It broke:</strong> throw. People are asked to try again, and nothing they
          typed is lost.
        </li>
      </ul>

      <h2 className={h2}>Your own database</h2>
      <p className={p}>In Next.js, a server function is enough. Check what comes in: anyone can call it.</p>
      <Code>{`"use server";

export async function requestStay(request: StayRequest) {
  const errors = check(request);
  if (errors) return { errors };
  const isFree = await db.stays.hold(request);
  if (!isFree) return { message: "Those nights have just gone." };
}`}</Code>

      <h2 className={h2}>An API behind a gateway</h2>
      <p className={p}>
        Keep the token on your server and pass the request on. The section never sees the token, and doesn&apos;t mind
        who issued it: Authentik, WSO2, Keycloak or your own.
      </p>
      <Code>{`"use server";

export async function requestStay(request: StayRequest) {
  const session = await getSession(); // from the login library you use
  const answer = await fetch(\`\${process.env.GATEWAY_URL}/stays\`, {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${session?.accessToken}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });
  if (answer.status === 401) return { message: "You've been signed out. Sign in, then send it again." };
  if (answer.status === 422) return { errors: await answer.json() };
  if (!answer.ok) throw new Error(\`The gateway answered \${answer.status}\`);
}`}</Code>

      <h2 className={h2}>No backend yet</h2>
      <p className={p}>
        Our connectors email you what was sent, through Resend. They need Next.js and three settings, and until those
        are filled in the form says that nothing was sent.
      </p>
      <Code>npx shadcn@latest add https://anwyn.surajpathak.com/r/connect-contact-message.json</Code>

      <h2 className={h2}>What can be connected so far</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-foreground/85 marker:text-muted">
        {connected.map(({ slug, name }) => (
          <li key={slug}>
            <Link href={`/sections/${slug}`} className={link}>
              {name}
            </Link>
          </li>
        ))}
      </ul>
      <p className={p}>
        Share, API keys and Getting started take functions of their own, shown on their pages. Help calls a route, and
        ours answers with Claude. Sign in, Checkout and the Footer&apos;s letter still have a stand-in function at the
        top of their file, for you to replace.
      </p>
    </DocPage>
  );
}
