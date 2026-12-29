import type { ComponentType } from "react";
import type { SectionSlug } from "@/content/sections";
import { sendMessage } from "@/connectors/contact-message";
import { requestStay } from "@/connectors/stay-request";
import ApiKeysExample from "./examples/api-keys";
import CookiesExample from "./examples/cookies";
import FeedbackExample from "./examples/feedback";
import GettingStartedExample from "./examples/getting-started";
import HeaderExample from "./examples/header";
import HelpExample from "./examples/help";
import ShareExample from "./examples/share";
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

/** Those that are a button, or a card of an ordinary width, stand in the middle. */
const middle = "grid min-h-svh place-items-center bg-background px-5 py-10 text-foreground";

/** What is previewed for the working parts is their example, which is also what their page shows to copy. */
export const sectionComponents: Record<SectionSlug, ComponentType> = {
  help: () => (
    <>
      <Questions />
      <HelpExample />
    </>
  ),
  share: () => (
    <div className={middle}>
      <ShareExample />
    </div>
  ),
  "api-keys": ApiKeysExample,
  "getting-started": () => (
    <div className={middle}>
      <div className="w-full max-w-xl">
        <GettingStartedExample />
      </div>
    </div>
  ),
  feedback: () => (
    <div className="flex min-h-svh items-start justify-end bg-background p-5 sm:p-8">
      <FeedbackExample />
    </div>
  ),
  cookies: () => (
    <CookiesExample>
      <HeroProduct />
    </CookiesExample>
  ),
  header: () => (
    <HeaderExample>
      <HeroProduct />
    </HeaderExample>
  ),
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
