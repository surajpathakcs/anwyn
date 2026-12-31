export interface Template {
  slug: string;
  name: string;
  blurb: string;
  /** For one that installs with a command: the folder with its parts, and the name of the guide and the routes. */
  app?: string;
  /** One page that installs with a command, as app/<slug>. */
  copies?: boolean;
  /** Where it goes instead, if its slug is another template's address: app/<route>. */
  route?: string;
}

/** Whole pages made from the pieces. Each lives in `app/templates/<slug>`, with a picture in `public/templates`. */
export const templates: readonly Template[] = [
  {
    slug: "starter",
    name: "SaaS starter",
    blurb: "A site, sign-up and the app behind it, already joined up. One command, and it’s yours to change.",
    app: "starter",
  },
  {
    slug: "admin",
    name: "Dashboard",
    blurb: "For a product of your own: numbers, customers, team and plan. One file connects it to your API.",
    app: "dashboard",
  },
  {
    slug: "account",
    name: "Sign-up to paid",
    blurb: "Sign in, first steps, team, plans and billing, with what goes wrong. It works with the backend you have.",
    app: "account",
  },
  {
    slug: "portfolio",
    name: "Portfolio",
    blurb: "For a photographer or designer: projects, photographs, contact.",
    copies: true,
  },
  {
    slug: "introduction",
    name: "Introduction",
    blurb: "For a developer: the whole site is a few sentences, and the words open to show the work.",
    copies: true,
  },
  {
    slug: "visitors",
    name: "Who’s asking",
    blurb: "For a designer: it asks what brings you here, and puts that first. Each answer has its own link.",
    copies: true,
  },
  {
    slug: "landing",
    name: "Landing page",
    blurb: "For a small guest house, with rooms, dates and questions.",
    copies: true,
  },
  {
    slug: "dashboard",
    name: "Front desk",
    blurb: "A front desk for the day: arrivals, takings and bookings.",
    copies: true,
    route: "front-desk",
  },
];
