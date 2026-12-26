import type { Metadata } from "next";
import { Newsreader } from "next/font/google";
import { Composer } from "@/components/compose/composer";

export const metadata: Metadata = {
  title: "Put a site together",
  description: "Choose the sections, change the look, and take the code.",
};

// Only for the looks with a serif, so it waits until one is chosen.
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", preload: false });

export default function ComposePage() {
  return (
    <main className="mx-auto w-full max-w-[88rem] flex-1 px-6 pb-32">
      <h1 className="pt-16 text-4xl font-medium tracking-tight">Put a site together</h1>
      <p className="mt-4 mb-10 max-w-xl text-lg leading-8 text-muted">
        Choose the sections, change the look, and take the code.
      </p>
      <div className={newsreader.variable}>
        <Composer />
      </div>
    </main>
  );
}
