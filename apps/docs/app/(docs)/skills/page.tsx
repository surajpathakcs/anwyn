import type { Metadata } from "next";
import Link from "next/link";
import { Code, DocPage, h2, p } from "@/components/doc";
import { install, skills } from "@/content/skills";

export const metadata: Metadata = {
  title: "Skills",
  description: "What we know about building interfaces, written down for your AI agent.",
};

const link = "underline decoration-rule underline-offset-4 transition-colors hover:decoration-current";

export default function SkillsPage() {
  return (
    <DocPage>
      <h1 className="text-4xl font-medium tracking-tight">Skills</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
        What we learned making these components, written down for your AI agent. Claude Code, Cursor and others read a
        skill when the work calls for it.
      </p>

      {skills.map(({ slug, name, text, say, needsAnwyn }) => (
        <section key={slug} aria-labelledby={slug}>
          <h2 className={h2} id={slug}>
            {name}
          </h2>
          <p className={p}>{text}</p>
          <Code>{install(slug)}</Code>
          <p className={p}>
            Then say, for example: &ldquo;{say}&rdquo;
            {needsAnwyn ? null : (
              <span className="text-muted"> It works in any web project, with or without Anwyn.</span>
            )}
          </p>
        </section>
      ))}

      <h2 className={h2}>If your agent doesn&apos;t take skills</h2>
      <p className={p}>
        Each one is a plain text file. Paste it into the chat, or keep it in your project and point the agent at it. For
        the components, there is also{" "}
        <a href="/llms.txt" className={link}>
          llms.txt
        </a>
        , and a &ldquo;Copy for AI&rdquo; button on every{" "}
        <Link href="/components" className={link}>
          component&apos;s page
        </Link>
        .
      </p>
    </DocPage>
  );
}
