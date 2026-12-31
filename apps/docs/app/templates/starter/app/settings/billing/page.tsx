import type { Metadata } from "next";
import { Inside } from "@/starter/inside";
import { BillingSettings } from "@/account/billing";

export const metadata: Metadata = { title: "Billing" };

export default function BillingPage() {
  return (
    <Inside>
      <h1 className="sr-only">Settings</h1>
      <BillingSettings />
    </Inside>
  );
}
