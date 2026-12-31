import type { Metadata } from "next";
import { base as account, product } from "@/account/base";
import { trialDays } from "@/account/plans";
import { Pricing } from "@/sections/pricing";
import { Questions } from "@/sections/questions";
import { helpEmail } from "@/starter/base";
import { pricingPlans, pricingQuestions } from "@/starter/content";
import { Site } from "@/starter/site";

export const metadata: Metadata = {
  title: { absolute: `Pricing · ${product.name}` },
  description: `Every plan starts with ${String(trialDays)} days free, and no card.`,
};

export default function PricingPage() {
  return (
    <Site>
      <h1 className="sr-only">Pricing</h1>
      <Pricing plans={pricingPlans} start={account} yearIsWhole />
      <Questions questions={pricingQuestions} email={helpEmail} />
    </Site>
  );
}
