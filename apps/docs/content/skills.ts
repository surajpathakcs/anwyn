// The skills in /skills, for people who build with an AI agent. The page, the menu and the README follow this list.
export interface Skill {
  /** Its folder in /skills, and the name it's installed by. */
  slug: string;
  name: string;
  text: string;
  /** What to say to try it. */
  say: string;
  /** Only useful together with the library. */
  needsAnwyn?: boolean;
}

export const skills: readonly Skill[] = [
  {
    slug: "anwyn",
    name: "Anwyn",
    text: "Which component to pick, how to use it, how to match your colours, and what to check at the end.",
    say: "Build the settings page with Anwyn.",
    needsAnwyn: true,
  },
  {
    slug: "smooth-size",
    name: "Smooth size",
    text: "Cards, dialogs and lists that glide to a new size instead of snapping, in the few places that need it. It comes with the code to do it.",
    say: "The card jumps when the key appears. Make it smooth.",
  },
  {
    slug: "check-motion",
    name: "Check motion",
    text: "Watches a movement frame by frame in a real browser, and gives you numbers and a sheet of stills. It finds the frame that feels wrong.",
    say: "Check how the menu opens and closes.",
  },
  {
    slug: "finished-states",
    name: "Finished states",
    text: "The moments a demo leaves out: waiting, failing, being empty, changing your mind and pressing twice.",
    say: "What is still unfinished about this form?",
  },
];

export const install = (slug: string): string => `npx skills add surajpathakcs/anwyn --skill ${slug}`;
