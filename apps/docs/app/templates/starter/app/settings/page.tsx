import type { Metadata } from "next";
import { Inside } from "@/starter/inside";
import { Profile } from "@/account/profile";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <Inside>
      <Profile />
    </Inside>
  );
}
