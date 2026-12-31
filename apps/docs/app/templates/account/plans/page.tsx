import type { Metadata } from "next";
import { PlanPicker } from "@/account/plan-picker";

export const metadata: Metadata = { title: "Plans" };

export default function PlansPage() {
  return <PlanPicker />;
}
