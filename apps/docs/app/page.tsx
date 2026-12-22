import Link from "next/link";
import { Drawing } from "./_site/blueprint";
import { pieces } from "./_site/registry";

export default function Home() {
  return (
    <main className="flex-1 pb-32 pt-16">
      <div className="mx-auto w-full max-w-[52rem] px-6">
        <h1 className="text-4xl font-medium tracking-tight">Anwyn</h1>
        <p className="mt-4 max-w-md text-lg leading-8 text-muted">
          A tiny UI library of quiet, crafted effects for React. Each one is its own import, so you only ship what you
          use.
        </p>
        <pre className="mt-8 inline-block rounded-lg bg-code px-4 py-3 font-mono text-sm">npm i anwyn</pre>

        <h2 className="mt-20 text-sm font-medium uppercase tracking-widest text-muted">Components</h2>
      </div>
      <div className="mx-auto w-full max-w-[68rem] px-6">
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pieces.map(({ slug, name, blurb }) => (
            <li key={slug}>
              <Link
                href={"/" + slug}
                className="blueprint-card group block rounded-xl border border-rule p-3 transition-colors hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <div className="blueprint-frame">
                  <Drawing slug={slug} />
                </div>
                <div className="mt-3 px-1">
                  <span className="font-medium">{name}</span>
                  <p className="mt-1 text-sm leading-6 text-muted">{blurb}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
