import type { ComponentType } from "react";
import type { SectionSlug } from "@/content/sections";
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
  contact: Contact,
  "sign-in": SignIn,
  footer: Footer,
};
