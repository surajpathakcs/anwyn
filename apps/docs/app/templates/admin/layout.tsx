import type { Metadata } from "next";
import { Shell } from "@/dashboard/shell";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · Dashboard" } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
