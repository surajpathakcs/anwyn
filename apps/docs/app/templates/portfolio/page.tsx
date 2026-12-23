import type { Metadata } from "next";
import { About } from "./about";
import { Clients } from "./clients";
import { Contact } from "./contact";
import { person } from "./content";
import { Header } from "./header";
import { Hero } from "./hero";
import { Photos } from "./photos";
import { Work } from "./work";

export const metadata: Metadata = {
  title: { absolute: `${person.name}, photographer and web designer` },
  description: person.description,
};

/** Paper, ink and one moss green. Each is a pair: light, then dark. */
const palette =
  "[--paper:light-dark(#f7f5f0,#121310)] [--card:light-dark(#eeebe3,#1d1e1a)] [--ink:light-dark(#1d1e1a,#ebeae4)] [--quiet:light-dark(#65665e,#a0a198)] [--rule:light-dark(#dfdcd2,#2b2c27)] [--accent:light-dark(#3f6b3a,#9cc48f)]";

export default function PortfolioTemplate() {
  return (
    <div id="top" className={`${palette} flex-1 bg-(--paper) text-(--ink)`}>
      <Header />
      <div className="mx-auto max-w-[90rem]">
        <main>
          <Hero />
          <Work />
          <Photos />
          <Clients />
          <About />
        </main>
        <Contact />
      </div>
    </div>
  );
}
