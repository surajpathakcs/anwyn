import type { Metadata } from "next";
import { Suspense } from "react";
import { Reset } from "@/account/reset";

/** The address holds the link's secret, so it isn't passed on to any other site, or to search engines. */
export const metadata: Metadata = {
  title: "Choose a new password",
  referrer: "no-referrer",
  robots: { index: false },
};

export default function ResetPage() {
  return (
    <Suspense>
      <Reset />
    </Suspense>
  );
}
