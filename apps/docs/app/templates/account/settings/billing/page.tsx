import type { Metadata } from "next";
import { BillingSettings } from "@/account/billing";

export const metadata: Metadata = { title: "Billing" };

export default function BillingPage() {
  return <BillingSettings />;
}
