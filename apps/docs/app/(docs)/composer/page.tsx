import type { Metadata } from "next";
import { Newsreader } from "next/font/google";
import { connection } from "next/server";
import { Suspense } from "react";
import { Composer } from "@/components/compose/composer";

export const metadata: Metadata = {
  title: "Composer",
  description: "Put a site together from sections: choose the parts, change the look, and take the code.",
};

// Only for the looks with a serif, so it waits until one is chosen.
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", preload: false });

/** Waits for the address, which says what is put together, so the first thing anyone sees is that. */
async function Arranged() {
  await connection();
  return <Composer />;
}

export default function ComposePage() {
  return (
    <main className="mx-auto w-full max-w-[88rem] flex-1 px-6 pb-32">
      <h1 className="pt-16 text-4xl font-medium tracking-tight">Composer</h1>
      <p className="mt-4 mb-10 max-w-xl text-lg leading-8 text-muted">
        Put a site together from sections: choose the parts, change the look, and take the code.
      </p>
      <div className={newsreader.variable}>
        <Suspense fallback={<div className="min-h-svh" />}>
          <Arranged />
        </Suspense>
      </div>
    </main>
  );
}
