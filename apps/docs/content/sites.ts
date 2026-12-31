import { connectors, emailSettings, sections, type PartSlug, type SectionSlug } from "./sections";

export interface Site {
  slug: string;
  name: string;
  /** From the top of the page to the bottom. */
  parts: readonly PartSlug[];
}

/** Places to start from on the home page: sections whose words belong together. */
export const sites: readonly Site[] = [
  {
    slug: "product",
    name: "A product",
    parts: ["header", "hero-product", "features-scroll", "pricing", "quotes", "questions", "footer"],
  },
  {
    slug: "stay",
    name: "A place to stay",
    parts: ["stay-hero", "stay-rooms", "stay-notes", "stay-booking", "stay-questions"],
  },
  { slug: "photographer", name: "A photographer", parts: ["hero-name", "project-list", "experience", "contact"] },
];

export interface Palette {
  background: string;
  foreground: string;
  muted: string;
  rule: string;
  button: string;
}

export interface Look {
  slug: string;
  name: string;
  serif?: boolean;
  light: Palette;
  dark: Palette;
}

/** Themes for the site on the home page. Each has a light and a dark side, and follows the docs' own switch. */
export const looks: readonly Look[] = [
  {
    slug: "paper",
    name: "Paper",
    light: { background: "#ffffff", foreground: "#171717", muted: "#6b6a66", rule: "#e7e5e0", button: "#171717" },
    dark: { background: "#0e0e0d", foreground: "#ecebe8", muted: "#9a9893", rule: "#262624", button: "#ededed" },
  },
  {
    slug: "moss",
    name: "Moss",
    light: { background: "#e8ece0", foreground: "#1f2a1c", muted: "#55614f", rule: "#d0d8c5", button: "#3c5637" },
    dark: { background: "#141b13", foreground: "#e4eadb", muted: "#97a48f", rule: "#273124", button: "#c3d3b4" },
  },
  {
    slug: "clay",
    name: "Clay",
    serif: true,
    light: { background: "#f2e7db", foreground: "#33221a", muted: "#76594a", rule: "#e0cfbd", button: "#8a452b" },
    dark: { background: "#1f1612", foreground: "#f0e3d6", muted: "#b09a89", rule: "#372923", button: "#e0a684" },
  },
  {
    slug: "sea",
    name: "Sea",
    light: { background: "#e4ebee", foreground: "#14252d", muted: "#506670", rule: "#ccd8dd", button: "#1f4a5c" },
    dark: { background: "#0f181c", foreground: "#dfe9ed", muted: "#8fa3ac", rule: "#213038", button: "#a9cbd8" },
  },
];

export const nameOf = (part: SectionSlug): string => sections.find(({ slug }) => slug === part)!.name;

/** The name a section's file exports: "hero-name" is HeroName. */
export const componentOf = (part: SectionSlug): string =>
  part.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase());

const block = (selector: string, { background, foreground, muted, rule }: Palette): string =>
  `${selector} {
  --background: ${background};
  --foreground: ${foreground};
  --muted-foreground: ${muted};
  --border: ${rule};
}`;

/** The section as it's written on a page, with its function if it takes one. */
function tagOf(part: SectionSlug): string {
  const connect = sections.find(({ slug }) => slug === part)?.connect;
  const connector = connectors.find(({ slug }) => slug === connect?.connector);
  return `<${componentOf(part)}${connect && connector ? ` ${connect.prop}={${connector.function}}` : ""} />`;
}

/** What to put in a project to have this very site. */
export function codeOf(parts: readonly SectionSlug[], look: Look): { name: string; code: string }[] {
  const used = connectors.filter((connector) => parts.includes(connector.for));
  const command = [
    "npx shadcn@latest add",
    ...[...parts.map((part) => `section-${part}`), ...used.map(({ slug }) => `connect-${slug}`)].map(
      (item) => `  https://anwyn.surajpathak.com/r/${item}.json`,
    ),
  ];
  const imports = [
    ...parts.map((part) => `import { ${componentOf(part)} } from "@/components/sections/${part}";`),
    ...used.map((connector) => `import { ${connector.function} } from "@/connectors/${connector.slug}";`),
  ];
  const page = `${imports.join("\n")}

export default function Page() {
  return (
    <main>
${parts.map((part) => `      ${tagOf(part)}`).join("\n")}
    </main>
  );
}`;
  const theme = `${block(":root", look.light)}
${block(".dark", look.dark)}
${
  look.serif
    ? "/* Load Newsreader with next/font, or from Google Fonts. */\nbody {\n  font-family: Newsreader, Georgia, serif;\n}\n"
    : "/* Or your own typeface. */\nbody {\n  font-family: var(--font-geist-sans), system-ui, sans-serif;\n}\n"
}.anwyn-button,
.anwyn-form-button {
  --anwyn-button-color: ${look.light.button};
  --anwyn-form-color: ${look.light.button};
}
.dark :is(.anwyn-button, .anwyn-form-button) {
  --anwyn-button-color: ${look.dark.button};
  --anwyn-form-color: ${look.dark.button};
}`;
  return [
    { name: "Terminal", code: command.join(" \\\n") },
    { name: "page.tsx", code: page },
    { name: "globals.css", code: theme },
    ...(used.length > 0 ? [{ name: ".env.local", code: emailSettings.map((name) => `${name}=`).join("\n") }] : []),
  ];
}
