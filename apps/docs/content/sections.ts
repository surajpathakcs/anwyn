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
  | "footer"
  | "stay-hero"
  | "stay-rooms"
  | "stay-notes"
  | "stay-booking"
  | "stay-questions";

/** Sections whose words and pictures belong together. */
export type Family = "person" | "product" | "stay";

export const families: readonly { slug: Family; name: string; blurb: string }[] = [
  {
    slug: "stay",
    name: "A place to stay",
    blurb: "A guest house, from the front door to a booking in your inbox. All its words are in one file.",
  },
  { slug: "person", name: "A person", blurb: "For someone whose work is the thing to see." },
  { slug: "product", name: "A product", blurb: "For something people sign up to and pay for." },
];

export type ConnectorSlug = "stay-request" | "contact-message";

/**
 * Ready answers to "where does it go?", in `connectors/<slug>.ts`. A section never needs one: it takes any function.
 * All of these send an email.
 */
export const connectors: readonly { slug: ConnectorSlug; name: string; function: string; for: SectionSlug }[] = [
  { slug: "stay-request", name: "Stays to your inbox", function: "requestStay", for: "stay-booking" },
  { slug: "contact-message", name: "Messages to your inbox", function: "sendMessage", for: "contact" },
];
/** The settings they need. */
export const emailSettings = ["RESEND_API_KEY", "EMAIL_TO", "EMAIL_FROM"] as const;

export interface Section {
  slug: SectionSlug;
  name: string;
  blurb: string;
  family: Family;
  /** The prop that takes your function, and the connector of ours that can fill it. */
  connect?: { prop: string; connector: ConnectorSlug };
}

/**
 * Parts of a page, ready to copy. Each is one file, `sections/<slug>.tsx`, with a picture in `public/sections`.
 * The registry script reads this file, so it holds only data and types.
 */
export const sections: readonly Section[] = [
  {
    slug: "checkout",
    name: "Checkout",
    family: "product",
    blurb: "Slide to pay. One card is refused, one loses its connection halfway, and nobody is charged twice.",
  },
  {
    slug: "hero-name",
    name: "Hero, your name",
    family: "person",
    blurb: "Your name as wide as the page, over one photograph.",
  },
  {
    slug: "hero-product",
    name: "Hero, your product",
    family: "product",
    blurb: "What it does in one line, with the product under it.",
  },
  {
    slug: "project-list",
    name: "Project list",
    family: "person",
    blurb: "Big names. A picture of each follows the mouse.",
  },
  {
    slug: "project-grid",
    name: "Project grid",
    family: "person",
    blurb: "Tall pictures in two columns, one hanging lower.",
  },
  { slug: "experience", name: "Experience", family: "person", blurb: "Where you've worked, newest first." },
  {
    slug: "features-scroll",
    name: "Features",
    family: "product",
    blurb: "Words that stay still while the pictures scroll past.",
  },
  {
    slug: "pricing",
    name: "Pricing",
    family: "product",
    blurb: "Three plans, with prices that roll from months to years.",
  },
  { slug: "quotes", name: "Quotes", family: "product", blurb: "One customer at a time, set large." },
  { slug: "questions", name: "Questions", family: "product", blurb: "The common ones, and a person to ask the rest." },
  {
    slug: "contact",
    name: "Contact",
    family: "person",
    blurb: "An email address and a short form that shows its work.",
    connect: { prop: "onSend", connector: "contact-message" },
  },
  { slug: "sign-in", name: "Sign in", family: "product", blurb: "A form on one side, a photograph on the other." },
  { slug: "footer", name: "Footer", family: "product", blurb: "Links, a letter to join, and your name off the edge." },
  { slug: "stay-hero", family: "stay", name: "Welcome", blurb: "The place itself, as large as the window." },
  { slug: "stay-rooms", family: "stay", name: "Rooms", blurb: "Each room as a large card, gathering into a stack." },
  { slug: "stay-notes", family: "stay", name: "Guest book", blurb: "What guests wrote, going slowly past." },
  {
    slug: "stay-booking",
    family: "stay",
    name: "Request a stay",
    blurb: "A room, the nights and who's asking, sent wherever you like.",
    connect: { prop: "onRequest", connector: "stay-request" },
  },
  {
    slug: "stay-questions",
    family: "stay",
    name: "Before you come",
    blurb: "What people ask first, and an address for the rest.",
  },
];
