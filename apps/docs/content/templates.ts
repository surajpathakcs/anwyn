export interface Template {
  slug: string;
  name: string;
  blurb: string;
}

/** Whole pages made from the pieces. Each lives in `app/templates/<slug>`, with a picture in `public/templates`. */
export const templates: readonly Template[] = [
  { slug: "portfolio", name: "Portfolio", blurb: "For a photographer or designer: projects, photographs, contact." },
  { slug: "landing", name: "Landing page", blurb: "For a small guest house, with rooms, dates and questions." },
  { slug: "dashboard", name: "Dashboard", blurb: "A front desk for the day: arrivals, takings and bookings." },
];
