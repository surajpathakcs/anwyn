import { redirect } from "next/navigation";
import { settings } from "@/starter/base";

/** Settings are in the app. The payment page, and the emails, still send people here. */
export default function OldBillingPage() {
  redirect(`${settings}/billing`);
}
