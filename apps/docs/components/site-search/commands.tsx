import type { ReactNode } from "react";
import type { Command } from "anwyn/command-menu";
import { toast } from "anwyn/toast";
import { pieces } from "@/content/pieces";
import { searchWords } from "@/content/search-words";
import { sections } from "@/content/sections";
import { templates } from "@/content/templates";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);
const link = (
  <Icon>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </Icon>
);
const box = (
  <Icon>
    <path d="m12 3.5 7.5 4.25v8.5L12 20.5l-7.5-4.25v-8.5zM4.5 7.75 12 12l7.5-4.25M12 12v8.5" />
  </Icon>
);
const up = (
  <Icon>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
);
const copy = (
  <Icon>
    <path d="M9 9h10.5v10.5H9zM15 9V4.5H4.5V15H9" />
  </Icon>
);

async function copyText(text: string, done: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text); // browsers leave `clipboard` out of pages that aren't https
    toast.done(done);
  } catch {
    toast.failed("Your browser wouldn't let me copy that", { text });
  }
}

/** Everything the docs can do. `go` opens a page of theirs. */
export const siteCommands = (go: (path: string) => void): Command[] => [
  {
    id: "copy-link",
    label: "Copy link to this page",
    group: "This page",
    keywords: "share url address",
    icon: link,
    onSelect: () => void copyText(window.location.href, "Link copied"),
  },
  {
    id: "install",
    label: "Copy the install command",
    group: "This page",
    keywords: "npm package terminal",
    icon: copy,
    onSelect: () => void copyText("npm i anwyn", "Copied npm i anwyn"),
  },
  {
    id: "top",
    label: "Back to the top",
    group: "This page",
    keywords: "scroll up start",
    icon: up,
    onSelect: () => window.scrollTo({ top: 0, behavior: "smooth" }),
  },
  ...pieces.map(({ slug, name, blurb }) => ({
    id: slug,
    label: name,
    group: "Components",
    keywords: `${blurb} ${searchWords[slug]}`,
    icon: box,
    onSelect: () => go(`/${slug}`),
  })),
  ...sections.map(({ slug, name, blurb }) => ({
    id: `section-${slug}`,
    label: name,
    group: "Sections",
    keywords: `${blurb} section block`,
    icon: box,
    onSelect: () => go(`/sections/${slug}`),
  })),
  {
    id: "composer",
    label: "Composer",
    group: "Templates",
    keywords: "compose put a site together sections builder look code",
    icon: box,
    onSelect: () => go("/composer"),
  },
  ...templates.map(({ slug, name, blurb, app }) => ({
    id: `template-${slug}`,
    label: name,
    group: "Templates",
    keywords: `${blurb} template example site`,
    icon: box,
    onSelect: () => go(app ? `/${app}` : `/templates/${slug}`),
  })),
];
