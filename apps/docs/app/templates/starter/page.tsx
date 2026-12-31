import type { Metadata } from "next";
import { base as account, product } from "@/account/base";
import { FeaturesScroll } from "@/sections/features-scroll";
import { HeroProduct } from "@/sections/hero-product";
import { Questions } from "@/sections/questions";
import { helpEmail } from "@/starter/base";
import { about, questions, slogan } from "@/starter/content";
import { AppPicture, features, tourTitle } from "@/starter/pictures";
import { Site } from "@/starter/site";

export const metadata: Metadata = {
  title: { absolute: `${product.name}: ${slogan.toLowerCase()}` },
  description: about,
};

export default function HomePage() {
  return (
    <Site>
      <HeroProduct start={account} tour="#tour">
        <AppPicture />
      </HeroProduct>
      <div id="tour">
        <FeaturesScroll title={tourTitle} features={features} />
      </div>
      <div id="questions">
        <Questions questions={questions} email={helpEmail} />
      </div>
    </Site>
  );
}
