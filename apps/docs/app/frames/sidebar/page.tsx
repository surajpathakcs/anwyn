import type { Metadata } from "next";
import { Office } from "./office";

export const metadata: Metadata = { title: "Sidebar, full screen", robots: { index: false } };

export default function SidebarFrame() {
  return <Office />;
}
