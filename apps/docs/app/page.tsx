import Link from "next/link";

const components = [
  {
    href: "/reading-line",
    name: "Reading line",
    blurb: "Where you are in a long read: a glowing pixel rides a line past each section.",
  },
  {
    href: "/rose",
    name: "Rose",
    blurb: "A rose drawn from one equation, in small squares. Drag to turn it, click to let it wither.",
  },
  {
    href: "/holo-card",
    name: "Holo card",
    blurb: "Holographic trading cards with your content on them, alone or as a hand you can hold up.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[52rem] flex-1 px-6 pb-32 pt-16">
      <h1 className="text-4xl font-medium tracking-tight">Anwyn</h1>
      <p className="mt-4 max-w-md text-lg leading-8 text-muted">
        A tiny UI library of quiet, crafted effects for React. Each one is its own import, so you only ship what you
        use.
      </p>
      <pre className="mt-8 inline-block rounded-lg bg-code px-4 py-3 font-mono text-sm">npm i anwyn</pre>

      <h2 className="mt-20 text-sm font-medium uppercase tracking-widest text-muted">Components</h2>
      <ul className="mt-6 divide-y divide-rule border-y border-rule">
        {components.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="group flex items-baseline justify-between gap-6 py-5">
              <span className="font-medium">{c.name}</span>
              <span className="text-right text-sm text-muted transition-colors group-hover:text-foreground">
                {c.blurb}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
