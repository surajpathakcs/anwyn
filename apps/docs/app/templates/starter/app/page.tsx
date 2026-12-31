import type { Metadata } from "next";
import { Inside } from "@/starter/inside";
import { Overview } from "@/starter/overview";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage() {
  return (
    <Inside>
      <Overview />
    </Inside>
  );
}
