import { connectors, type Section } from "./sections";
import { componentOf } from "./sites";

/** Two ways to give a section its function, as files to show: your own API, and ours that sends an email. */
export function waysOf({ slug, connect }: Section): { name: string; code: string }[] {
  const connector = connectors.find((one) => one.slug === connect?.connector);
  if (!connect || !connector) return [];
  const name = componentOf(slug);
  const from = `import { ${name} } from "@/components/sections/${slug}";`;
  return [
    {
      name: "your-api.tsx",
      code: `"use client";

${from}

export function Connected${name}() {
  return (
    <${name}
      ${connect.prop}={async (data) => {
        const answer = await fetch("/api/${slug}", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (answer.status === 422) return { errors: await answer.json() };
        if (answer.status === 409) return { message: await answer.text() };
        if (!answer.ok) throw new Error(\`It answered \${answer.status}\`);
      }}
    />
  );
}`,
    },
    {
      name: "by-email.tsx",
      code: `${from}
import { ${connector.function} } from "@/connectors/${connector.slug}";

export default function Page() {
  return <${name} ${connect.prop}={${connector.function}} />;
}`,
    },
  ];
}
