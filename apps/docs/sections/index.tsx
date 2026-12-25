import type { ComponentType } from "react";
import type { SectionSlug } from "@/content/sections";
import { sendMessage } from "@/connectors/contact-message";
import { requestStay } from "@/connectors/stay-request";
import { Checkout } from "./checkout";
import { Contact } from "./contact";
import { Experience } from "./experience";
import { FeaturesScroll } from "./features-scroll";
import { Footer } from "./footer";
import { HeroName } from "./hero-name";
import { HeroProduct } from "./hero-product";
import { Pricing } from "./pricing";
import { ProjectGrid } from "./project-grid";
import { ProjectList } from "./project-list";
import { Questions } from "./questions";
import { Quotes } from "./quotes";
import { SignIn } from "./sign-in";
import { StayHero } from "./stay-hero";
import { StayRooms } from "./stay-rooms";
import { StayNotes } from "./stay-notes";
import { StayBooking } from "./stay-booking";
import { StayQuestions } from "./stay-questions";

export const sectionComponents: Record<SectionSlug, ComponentType> = {
  checkout: Checkout,
  "hero-name": HeroName,
  "hero-product": HeroProduct,
  "project-list": ProjectList,
  "project-grid": ProjectGrid,
  experience: Experience,
  "features-scroll": FeaturesScroll,
  pricing: Pricing,
  quotes: Quotes,
  questions: Questions,
  contact: () => <Contact onSend={sendMessage} />,
  "sign-in": SignIn,
  footer: Footer,
  "stay-hero": StayHero,
  "stay-rooms": StayRooms,
  "stay-notes": StayNotes,
  "stay-booking": () => <StayBooking onRequest={requestStay} />,
  "stay-questions": StayQuestions,
};
