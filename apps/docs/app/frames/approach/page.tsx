import type { Metadata } from "next";
import { Sample } from "./sample";

export const metadata: Metadata = { title: "Approach, full screen", robots: { index: false } };

export default function ApproachFramePage() {
  return <Sample />;
}
