import type { Metadata } from "next";
import { Inside } from "@/starter/inside";
import { Team } from "@/account/team";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <Inside>
      <Team />
    </Inside>
  );
}
