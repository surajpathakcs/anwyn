import type { Metadata } from "next";
import { Inside } from "@/starter/inside";
import { Keys } from "@/starter/keys";

export const metadata: Metadata = { title: "API keys" };

export default function KeysPage() {
  return (
    <Inside>
      <Keys />
    </Inside>
  );
}
