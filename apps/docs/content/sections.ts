/** Parts that follow one another down a page. */
export type PartSlug =
  | "header"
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

/** Things that do a job, wherever they're put: in a layout, a toolbar or a settings page. */
export type ToolSlug = "help" | "share" | "api-keys" | "getting-started" | "feedback" | "cookies";

export type SectionSlug = PartSlug | ToolSlug;

/** Sections whose words and pictures belong together. */
export type Family = "tool" | "person" | "product" | "stay";

export const families: readonly { slug: Family; name: string; blurb: string }[] = [
  {
    slug: "tool",
    name: "Working parts",
    blurb: "What every product needs and nobody wants to build again. Give each your functions, and it does the rest.",
  },
  {
    slug: "stay",
    name: "A place to stay",
    blurb: "A guest house, from the front door to a booking in your inbox. All its words are in one file.",
  },
  { slug: "person", name: "A person", blurb: "For someone whose work is the thing to see." },
  { slug: "product", name: "A product", blurb: "For something people sign up to and pay for." },
];

export type ConnectorSlug = "stay-request" | "contact-message" | "feedback-note";

/**
 * Ready answers to "where does it go?", in `connectors/<slug>.ts`. A section never needs one: it takes any function.
 * All of these send an email.
 */
export const connectors: readonly { slug: ConnectorSlug; name: string; function: string; for: SectionSlug }[] = [
  { slug: "stay-request", name: "Stays to your inbox", function: "requestStay", for: "stay-booking" },
  { slug: "contact-message", name: "Messages to your inbox", function: "sendMessage", for: "contact" },
  { slug: "feedback-note", name: "Feedback to your inbox", function: "sendFeedback", for: "feedback" },
];
/** The settings they need. */
export const emailSettings = ["RESEND_API_KEY", "EMAIL_TO", "EMAIL_FROM"] as const;

/** A connector that is a route of its own in Next.js. The section calls it without being told to. */
export interface Route {
  slug: string;
  name: string;
  for: SectionSlug;
  path: string;
  dependencies: readonly string[];
  env: readonly string[];
}
export const routes: readonly Route[] = [
  {
    slug: "help-answers",
    name: "Answers from Claude",
    for: "help",
    path: "/api/help",
    dependencies: ["@anthropic-ai/sdk"],
    env: ["ANTHROPIC_API_KEY"],
  },
];

export interface Section {
  slug: SectionSlug;
  name: string;
  blurb: string;
  family: Family;
  /** The prop that takes your function, and the connector of ours that can fill it. */
  connect?: { prop: string; connector: ConnectorSlug };
  /** Where it goes, if that isn't a page. */
  goes?: string;
}

/**
 * Parts of a page, ready to copy. Each is one file, `sections/<slug>.tsx`, with a picture in `public/sections`.
 * The registry script reads this file, so it holds only data and types.
 */
export const sections: readonly Section[] = [
  {
    slug: "help",
    name: "Help",
    family: "tool",
    blurb:
      "A button in the corner that answers questions with AI, as it thinks of them. It can be stopped and retried.",
    goes: "In your layout, so it stays open from page to page:",
  },
  {
    slug: "share",
    name: "Share",
    family: "tool",
    blurb: "Invite people by email, choose what each can do, and copy a link.",
    goes: "Beside the title of whatever is shared:",
  },
  {
    slug: "api-keys",
    name: "API keys",
    family: "tool",
    blurb: "Make a key, see it once, copy it, and revoke it later. It won’t let you lose one by accident.",
    goes: "On a settings page:",
  },
  {
    slug: "getting-started",
    name: "Getting started",
    family: "tool",
    blurb: "The first few things to do in a new account. It opens the next as each is done.",
    goes: "At the top of the first page people see when they sign in:",
  },
  {
    slug: "feedback",
    name: "Feedback",
    family: "tool",
    blurb: "A small button and a ten-second note, sent to you with the page it was written on.",
    connect: { prop: "onSend", connector: "feedback-note" },
    goes: "In your header or sidebar:",
  },
  {
    slug: "cookies",
    name: "Cookie consent",
    family: "tool",
    blurb: "Holds your scripts back until people say yes, and makes no as easy.",
    goes: "At the end of your layout, inside the body. For a Cookies link in your footer, call openCookies.",
  },
  {
    slug: "header",
    name: "Header",
    family: "product",
    blurb: "Menus that open into links and a story, and a page of their own on a phone.",
    goes: "At the top of your layout, inside the body:",
  },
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

/** Those that can follow one another down a page. */
export const pageParts = sections.filter(
  (section): section is Section & { slug: PartSlug } => section.family !== "tool",
);
