export type SectionSlug =
  | "checkout"
  | "hero-name"
  | "hero-product"
  | "project-list"
  | "project-grid"
  | "experience"
  | "features-scroll"
  | "pricing"
  | "quotes"
  | "questions"
  | "contact"
  | "sign-in"
  | "footer";

export interface Section {
  slug: SectionSlug;
  name: string;
  blurb: string;
}

/**
 * Parts of a page, ready to copy. Each is one file, `sections/<slug>.tsx`, with a picture in `public/sections`.
 * The registry script reads this file, so it holds only data and types.
 */
export const sections: readonly Section[] = [
  {
    slug: "checkout",
    name: "Checkout",
    blurb: "Slide to pay. One card is refused, one loses its connection halfway, and nobody is charged twice.",
  },
  { slug: "hero-name", name: "Hero, your name", blurb: "Your name as wide as the page, over one photograph." },
  { slug: "hero-product", name: "Hero, your product", blurb: "What it does in one line, with the product under it." },
  { slug: "project-list", name: "Project list", blurb: "Big names. A picture of each follows the mouse." },
  { slug: "project-grid", name: "Project grid", blurb: "Tall pictures in two columns, one hanging lower." },
  { slug: "experience", name: "Experience", blurb: "Where you've worked, newest first." },
  { slug: "features-scroll", name: "Features", blurb: "Words that stay still while the pictures scroll past." },
  { slug: "pricing", name: "Pricing", blurb: "Three plans, with prices that roll from months to years." },
  { slug: "quotes", name: "Quotes", blurb: "One customer at a time, set large." },
  { slug: "questions", name: "Questions", blurb: "The common ones, and a person to ask the rest." },
  { slug: "contact", name: "Contact", blurb: "An email address and a short form that shows its work." },
  { slug: "sign-in", name: "Sign in", blurb: "A form on one side, a photograph on the other." },
  { slug: "footer", name: "Footer", blurb: "Links, a letter to join, and your name off the edge." },
];
