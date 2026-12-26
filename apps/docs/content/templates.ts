export interface Template {
  slug: string;
  name: string;
  blurb: string;
  /** For one that installs with a command: the folder with its parts, and the name of the guide and the routes. */
  app?: string;
}

/** Whole pages made from the pieces. Each lives in `app/templates/<slug>`, with a picture in `public/templates`. */
export const templates: readonly Template[] = [
  {
    slug: "admin",
    name: "Dashboard",
    blurb: "For a product of your own: numbers, customers, team and plan. One file connects it to your API.",
    app: "dashboard",
  },
  { slug: "portfolio", name: "Portfolio", blurb: "For a photographer or designer: projects, photographs, contact." },
  { slug: "landing", name: "Landing page", blurb: "For a small guest house, with rooms, dates and questions." },
  { slug: "dashboard", name: "Front desk", blurb: "A front desk for the day: arrivals, takings and bookings." },
];
