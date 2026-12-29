import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { sendMessage } from "@/connectors/contact-message";
import { requestStay } from "@/connectors/stay-request";
import type { PartSlug } from "@/content/sections";

// These two take a function. Ours has no key here, so it says that nothing was sent.
const Contact = dynamic(() => import("@/sections/contact").then((file) => file.Contact));
const StayBooking = dynamic(() => import("@/sections/stay-booking").then((file) => file.StayBooking));

/** The sections, each fetched only once it's on the page. */
export const parts: Record<PartSlug, ComponentType> = {
  header: dynamic(() => import("@/sections/header").then((file) => file.Header)),
  checkout: dynamic(() => import("@/sections/checkout").then((file) => file.Checkout)),
  "hero-name": dynamic(() => import("@/sections/hero-name").then((file) => file.HeroName)),
  "hero-product": dynamic(() => import("@/sections/hero-product").then((file) => file.HeroProduct)),
  "project-list": dynamic(() => import("@/sections/project-list").then((file) => file.ProjectList)),
  "project-grid": dynamic(() => import("@/sections/project-grid").then((file) => file.ProjectGrid)),
  experience: dynamic(() => import("@/sections/experience").then((file) => file.Experience)),
  "features-scroll": dynamic(() => import("@/sections/features-scroll").then((file) => file.FeaturesScroll)),
  pricing: dynamic(() => import("@/sections/pricing").then((file) => file.Pricing)),
  quotes: dynamic(() => import("@/sections/quotes").then((file) => file.Quotes)),
  questions: dynamic(() => import("@/sections/questions").then((file) => file.Questions)),
  contact: () => <Contact onSend={sendMessage} />,
  "sign-in": dynamic(() => import("@/sections/sign-in").then((file) => file.SignIn)),
  footer: dynamic(() => import("@/sections/footer").then((file) => file.Footer)),
  "stay-hero": dynamic(() => import("@/sections/stay-hero").then((file) => file.StayHero)),
  "stay-rooms": dynamic(() => import("@/sections/stay-rooms").then((file) => file.StayRooms)),
  "stay-notes": dynamic(() => import("@/sections/stay-notes").then((file) => file.StayNotes)),
  "stay-booking": () => <StayBooking onRequest={requestStay} />,
  "stay-questions": dynamic(() => import("@/sections/stay-questions").then((file) => file.StayQuestions)),
};
