import type { Metadata } from "next";
import { SettingsFrame } from "@/account/settings-frame";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame>{children}</SettingsFrame>;
}
